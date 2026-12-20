FROM apify/actor-python:3.12
USER root
RUN apt-get update \
 && apt-get install -y --no-install-recommends libreoffice-impress poppler-utils fontconfig \
    fonts-noto-core fonts-noto-cjk fonts-liberation2 fonts-crosextra-carlito fonts-crosextra-caladea fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/* && fc-cache -f
USER myuser
COPY --chown=myuser:myuser requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=myuser:myuser . ./
CMD ["python3", "-m", "src"]
