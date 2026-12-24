FROM python:3.13-slim
ENV DATA_DIR=/data PORT=8090 PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
 && useradd --uid 1000 --no-create-home boxspine \
 && install -d -o boxspine -g boxspine -m 700 /data
COPY . .
USER boxspine
VOLUME /data
EXPOSE 8090
HEALTHCHECK --interval=60s --timeout=5s --start-period=10s \
  CMD ["python", "-c", "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.environ['PORT'] + '/api/sante', timeout=4)"]
CMD ["python", "app.py"]
