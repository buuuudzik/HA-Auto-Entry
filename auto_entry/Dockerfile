FROM node:24-alpine
WORKDIR /app
COPY mobile.mjs control.mjs server.mjs model.mjs runtime.mjs home-assistant.mjs ./
COPY web ./web
COPY custom_components ./custom_components
CMD ["node", "server.mjs"]
