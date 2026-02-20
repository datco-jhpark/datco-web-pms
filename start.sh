#!/bin/bash

echo "==================================="
echo "DATCO PMS - Starting Services"
echo "==================================="
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "Error: Docker is not running. Please start Docker Desktop."
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "Error: docker-compose is not installed."
    exit 1
fi

echo "Starting Docker containers..."
docker-compose up -d

echo ""
echo "Waiting for services to be ready..."
sleep 10

echo ""
echo "==================================="
echo "Services are starting!"
echo "==================================="
echo ""
echo "Frontend:      http://localhost:3000"
echo "Backend API:   http://localhost:8000"
echo "API Docs:      http://localhost:8000/api/docs"
echo "Nginx:         http://localhost"
echo "MinIO Console: http://localhost:9001"
echo ""
echo "Default accounts:"
echo "  Admin:    admin@datco.com / admin123"
echo "  Client:   client@abc.com / admin123"
echo "  Supplier: supplier@xyz.com / admin123"
echo ""
echo "==================================="
echo "To view logs: docker-compose logs -f"
echo "To stop:      docker-compose down"
echo "==================================="
