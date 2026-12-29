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

WORKDIR /app
COPY --from=server /app ./
COPY --from=client /src/client/dist ./wwwroot/
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "MovieStore.Api.dll"]
