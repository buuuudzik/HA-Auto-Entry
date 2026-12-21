import { createServer } from "node:http";
import {
  chmod,
  lstat,
  mkdir,
  readFile,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { createHomeAssistant } from "./home-assistant.mjs";
import { createRuntime } from "./runtime.mjs";

const root = new URL("./", import.meta.url);
const moduleName = "auto-entry.js";
const resource = "/local/auto_entry/" + moduleName;

const json = (response, status, data) => {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(data));
};

async function body(request) {
  if (request.headers["content-type"]?.split(";")[0] !== "application/json")
    throw new Error("Expected application/json.");
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 2_000_000) throw new Error("Configuration exceeds 2 MB.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function widgetAssets(home) {
  const bundle = await readFile(new URL("web/widget.js", root));
  const locale = await readFile(new URL("web/locale.js", root));
  const journey = await readFile(new URL("web/journey.js", root));
  const version = createHash("sha256")
    .update(bundle)
    .update(locale)
    .update(journey)
    .digest("hex")
    .slice(0, 16);
  const directory = join(home, "www", "auto_entry");
  const sources = [
    "manifest.json",
    "__init__.py",
    "config_flow.py",
    "sensor.py",
    "switch.py",
    "select.py",
    "number.py",
    "setting.py",
    "strings.json",
    ...["en", "pl", "de", "es", "fr", "it", "pt"].map(
      (lang) => "translations/" + lang + ".json",
    ),
    "brand/icon.png",
    "brand/icon@2x.png",
  ];
  const integration = await Promise.all(
    sources.map(async (file) => [
      join(home, "custom_components", "auto_entry", file),
      await readFile(new URL("custom_components/auto_entry/" + file, root)),
    ]),
  );
  return {
    version,
    integration,
    assets: [
      ...integration,
      [join(directory, version, "widget.js"), bundle],
      [join(directory, version, "journey.js"), journey],
      [join(directory, version, "locale.js"), locale],
      [
        join(directory, "version.json"),
        Buffer.from(JSON.stringify({ version })),
      ],
      [
        join(directory, moduleName),
        Buffer.from(`const r=await fetch(new URL('./version.json',import.meta.url),{cache:'no-store'})
if(!r.ok) throw new Error('AutoEntry widgets are not installed')
const {version}=await r.json()
if(!/^[a-f0-9]{16}$/.test(version)) throw new Error('Invalid AutoEntry resource version')
await import(new URL('./'+version+'/widget.js',import.meta.url).href)
`),
      ],
    ],
  };
}

const current = async ([path, content]) =>
  (
    await readFile(path).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    })
  )?.equals(content) ?? false;

async function installWidgets(home) {
  for (const [path, content] of (await widgetAssets(home)).assets) {
    await mkdir(dirname(path), { recursive: true });
    const temporary = path + "." + randomUUID() + ".tmp";
    try {
      await writeFile(temporary, content, { flag: "wx" });
      await rename(temporary, path);
    } finally {
      await unlink(temporary).catch(() => {});
    }
  }
}

async function widgetSetup(home) {
  const { version, integration, assets } = await widgetAssets(home);
  return {
    version,
    resource,
    integrationCurrent: (await Promise.all(integration.map(current))).every(
      Boolean,
    ),
    cardsCurrent: (
      await Promise.all(assets.slice(integration.length).map(current))
    ).every(Boolean),
  };
}

const staticFiles = new Map([
  ["", ["index.html", "text/html"]],
  ["index.html", ["index.html", "text/html"]],
  ["app.js", ["app.js", "text/javascript"]],
  ["locale.js", ["locale.js", "text/javascript"]],
  ["week.js", ["week.js", "text/javascript"]],
  ["journey.js", ["journey.js", "text/javascript"]],
  ["widget.js", ["widget.js", "text/javascript"]],
  ["style.css", ["style.css", "text/css"]],
]);

export function createApp(
  runtime,
  { home = "/homeassistant", local = false, ingress = "172.30.32.2" } = {},
) {
  return createServer(async (request, response) => {
    if (
      !local &&
      ![ingress, "::ffff:" + ingress].includes(request.socket.remoteAddress)
    ) {
      return json(response, 403, { error: "Access denied." });
    }
    const path = new URL(request.url, "http://localhost").pathname.slice(1);
    try {
      if (request.method === "GET") {
        if (path === "api/logs") return json(response, 200, runtime.logs());
        if (path === "api/status") return json(response, 200, runtime.panel());
        if (path === "api/widgets")
          return json(response, 200, {
            ...(await widgetSetup(home)),
            loaded: await runtime.loaded(),
            editable: !local,
          });
        const asset = staticFiles.get(path);
        if (asset) {
          const content = await readFile(new URL("web/" + asset[0], root));
          response.writeHead(200, {
            "Content-Type": asset[1] + "; charset=utf-8",
            "Cache-Control": "no-cache",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy":
              "img-src 'self' data:; default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'",
          });
          return response.end(content);
        }
      }
      if (request.method === "POST" && path === "api/pause") {
        const { entry, pause } = await body(request);
        if (![true,false,"today"].includes(pause)) throw Error("Invalid pause");
        return json(response, 200, runtime.preferences({ entry, pause }));
      }
      if (request.method === "PUT" && path === "api/config") {
        await runtime.configure(await body(request));
        return json(response, 200, runtime.panel());
      }
      if (request.method === "POST" && path === "api/widgets" && !local) {
        await installWidgets(home);
        return json(response, 200, {
          ...(await widgetSetup(home)),
          loaded: await runtime.loaded(),
          editable: true,
        });
      }
      return json(response, 404, { error: "Not found." });
    } catch (error) {
      return json(response, 400, { error: error.message });
    }
  });
}

export async function startWidgetBridge(runtime, home) {
  const path = join(home, ".auto_entry", "cards.sock");
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  try {
    if (!(await lstat(path)).isSocket())
      throw new Error("Widget socket path is occupied.");
    await unlink(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const server = createServer(async (request, response) => {
    if (
      request.method === "POST" &&
      ["/manual", "/setting", "/failed", "/preferences"].includes(request.url)
    ) {
      try {
        const input = await body(request);
        if (request.url === "/preferences")
          return json(response, 200, runtime.preferences(input));
        if (request.url === "/failed") {
          runtime.commandFailed(input);
          return json(response, 200, {});
        }
        return json(
          response,
          200,
          request.url === "/manual"
            ? runtime.manual(input)
            : (runtime.setting(input), {}),
        );
      } catch {
        return json(response, 409, {});
      }
    }
    if (request.method !== "GET") return json(response, 405, {});
    if (request.url === "/view")
      return json(response, 200, runtime.widgetView());
    if (request.url !== "/entities") return json(response, 404, {});
    response.writeHead(200, { "Content-Type": "application/x-ndjson" });
    const unsubscribe = runtime.subscribeEntities((view) => {
      if (!view || response.writableLength > 2_000_000)
        return response.destroy();
      response.write(JSON.stringify(view) + "\n");
    });
    const heartbeat = setInterval(() => response.write("\n"), 15000);
    response.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(path, () => {
      server.off("error", reject);
      resolve();
    });
  });
  try {
    await chmod(path, 0o600);
  } catch (error) {
    server.close();
    throw error;
  }
  return server;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const local = process.env.AUTO_ENTRY_DEV === "1";
  const home = "/homeassistant";
  const ha = createHomeAssistant({
    token: process.env.SUPERVISOR_TOKEN,
    core: process.env.AUTO_ENTRY_HA_URL,
  });
  const runtime = createRuntime({
    ha,
    file: process.env.AUTO_ENTRY_DATA ?? "/data/auto-entry.json",
  });
  const bridge = local
    ? undefined
    : await startWidgetBridge(runtime, home).catch((error) => {
        console.error(error.message);
      });
  if (
    !local &&
    (await lstat(join(home, "www", "auto_entry"))
      .then((item) => item.isDirectory())
      .catch(() => false))
  ) {
    await installWidgets(home).catch((error) => console.error(error.message));
  }
  const server = createApp(runtime, { home, local });
  server.listen(
    Number(process.env.AUTO_ENTRY_PORT ?? 8099),
    local ? "127.0.0.1" : "0.0.0.0",
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, async () => {
      server.close();
      bridge?.close();
      bridge?.closeAllConnections();
      await runtime.stop();
    });
}
