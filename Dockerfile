# Stage 1: Build React + TypeScript Frontend
FROM node:20-alpine AS frontend-build
WORKDIR /src/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build ASP.NET Core Backend + Embed Frontend into wwwroot
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend-build
WORKDIR /src/backend
COPY backend/FleetIQ.API/FleetIQ.API.csproj ./FleetIQ.API/
RUN dotnet restore ./FleetIQ.API/FleetIQ.API.csproj
COPY backend/FleetIQ.API/ ./FleetIQ.API/
COPY --from=frontend-build /src/frontend/dist ./FleetIQ.API/wwwroot
RUN dotnet publish ./FleetIQ.API/FleetIQ.API.csproj -c Release -o /app/publish

# Stage 3: Runtime Image
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=backend-build /app/publish .
COPY data/fleetiq_simulated_operations_1200.csv ./data/fleetiq_simulated_operations_1200.csv

ENV Database__Provider=Sqlite
EXPOSE 8080

CMD ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} dotnet FleetIQ.API.dll"]
