
# Stage 1: Build the ASP.NET Core API using the .NET 11 SDK.
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build

WORKDIR /src

# Copy the project file and restore NuGet dependencies.
COPY ["AzurePdfChatbot.Api.csproj", "./"]
RUN dotnet restore "AzurePdfChatbot.Api.csproj"

# Copy the remaining API source code.
COPY . .

# Publish the API in Release mode.
RUN dotnet publish "AzurePdfChatbot.Api.csproj" \
    -c Release \
    -o /app/publish \
    /p:UseAppHost=false

# Stage 2: Run the published API using the smaller runtime image.
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final

WORKDIR /app

# Copy the published application from the build stage.
COPY --from=build /app/publish .

# Render supplies the PORT environment variable.
# Use port 10000 as a fallback for local container testing.
ENV PORT=10000

# Start the API and listen on all network interfaces.
ENTRYPOINT ["sh", "-c", "dotnet AzurePdfChatbot.Api.dll --urls http://0.0.0.0:${PORT:-10000}"]
