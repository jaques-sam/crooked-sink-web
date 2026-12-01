FROM docker.io/trailbase/trailbase:latest
# Site + first-run content. The depot (database, uploads, config) is the ./data volume.
USER root
RUN cp -r /app/traildepot/wasm /app/traildepot-wasm   # the mount hides the image's own wasm (auth UI)
COPY site /app/site
COPY seed /app/seed
COPY --chmod=755 scripts/entrypoint.sh /entrypoint.sh
USER trailbase
ENV HOME=/tmp DEPOT=/app/traildepot PUBLIC_DIR=/app/site ADDRESS=0.0.0.0:4000 \
    HEALTH_URL=http://127.0.0.1:4000/api/healthcheck
ENTRYPOINT ["/entrypoint.sh"]
