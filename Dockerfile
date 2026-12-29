FROM node:24-alpine AS client
WORKDIR /src/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:11.0 AS server
WORKDIR /src
COPY server/MovieStore.Api/MovieStore.Api.csproj server/MovieStore.Api/
RUN dotnet restore server/MovieStore.Api/MovieStore.Api.csproj
COPY server/ server/
RUN dotnet publish server/MovieStore.Api/MovieStore.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0

ARG WITH_VOICE=false
ARG VOICES_COMMIT=b35e8d70c72a6e090b48d2886a80bce91d8a9593
RUN if [ "$WITH_VOICE" = "true" ]; then \
      apt-get update \
      && apt-get install -y --no-install-recommends python3 python3-venv curl ca-certificates \
      && rm -rf /var/lib/apt/lists/* \
      && python3 -m venv /opt/piper \
      && /opt/piper/bin/pip install --no-cache-dir piper-tts==1.9.3 \
      && mkdir -p /opt/voices && cd /opt/voices \
      && for v in en/en_US/ryan/high/en_US-ryan-high ru/ru_RU/dmitri/medium/ru_RU-dmitri-medium; do \
           for ext in onnx onnx.json; do \
             curl -fsSLO "https://huggingface.co/rhasspy/piper-voices/resolve/${VOICES_COMMIT}/${v}.${ext}"; \
           done; \
         done; \
    fi
ENV Voice__Python=/opt/piper/bin/python \
    Voice__VoicesPath=/opt/voices

WORKDIR /app
COPY --from=server /app ./
COPY --from=client /src/client/dist ./wwwroot/
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "MovieStore.Api.dll"]
