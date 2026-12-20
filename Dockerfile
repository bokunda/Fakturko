# Fakturko API: invoice JSON in, PDF out. Nothing is stored.
#   docker build -t fakturko .
#   docker run --rm -p 8080:8080 -e FAKTURKO_TOKEN=change-me fakturko
FROM node:22-alpine
RUN apk add --no-cache chromium
ENV CHROME_PATH=/usr/bin/chromium-browser \
    FAKTURKO_NO_SANDBOX=1 \
    NODE_ENV=production
WORKDIR /app
COPY package.json LICENSE ./
COPY cli/fakturko.mjs ./cli/
COPY js/vendor/qrcode.js ./js/vendor/
COPY js/i18n.js js/ips.js js/invoice.js ./js/
COPY css/invoice.css css/fonts.css ./css/
COPY fonts ./fonts
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
ENTRYPOINT ["node", "cli/fakturko.mjs"]
CMD ["serve", "--host", "0.0.0.0", "--port", "8080"]
