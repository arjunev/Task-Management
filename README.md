# Role-Based Task Management

A full-stack task management application with a React client and an ASP.NET Core Web API using clean architecture and SQL Server.

The project includes the database setup and seed data needed to run the app locally, including the default seeded users for login.

## Structure

- `server/TaskManagement.Api`: HTTP controllers, JWT configuration, Swagger/OpenAPI
- `server/TaskManagement.Application`: DTOs and service interfaces
- `server/TaskManagement.Domain`: entities and enums
- `server/TaskManagement.Infrastructure`: EF Core SQL Server persistence, seed data, and service implementations
- `server/TaskManagement.Infrastructure/Data/Migrations`: EF Core migration history for the database schema
- `client`: React + TypeScript + Vite client

## Run locally

Prerequisites:

- .NET 10 SDK, not only the .NET runtime
- Node.js and npm
- SQL Server Express with the `localhost\SQLEXPRESS` instance running

Verify the .NET SDK:

```powershell
dotnet --version
```

1. Ensure SQL Server Express is running. The application uses the `TaskManagement` database configured in `server/TaskManagement.Api/appsettings.json`.
2. Apply the existing EF Core migrations from the repository root:

```powershell
dotnet ef database update --project server/TaskManagement.Infrastructure --startup-project server/TaskManagement.Api
```

The API also applies pending migrations automatically when it starts. The database includes seed users for login and task data setup.

3. Start the API:

```powershell
dotnet run --project server/TaskManagement.Api --launch-profile http
```

The API is available at `http://localhost:5038`. The development OpenAPI document is available at `http://localhost:5038/openapi/v1.json`.

4. Start the client in another terminal:

```powershell
cd client
npm install
npm run dev
```

Run tests:

```powershell
dotnet test server/TaskManagement.Tests/TaskManagement.Tests.csproj
cd client
npm test
```

Set `VITE_API_URL` if the API is not running at `http://localhost:5038/api`.

The client uses `/login` for authentication, `/home` for the protected task workspace, and `/users` for the Admin-only user-management page. Home and User Management navigation is available from the shared top navigation.

## Seed credentials

- Admin: `admin@test.com` / `Admin@123`
- User: `user@test.com` / `User@123`

## Current features

- Task creation starts with `To Do`; status is changed from the task list.
- Task status options: `To Do`, `In Progress`, and `Completed`.
- Search by title, status and priority filters, due-date or created-date sorting, and 5/10/15/20 tasks per page.
- Task descriptions are limited to 250 characters.
- Admin users can view all tasks and manage users and roles. Standard users can view and manage only their own tasks.
- User Management supports Admin/User filtering, pagination, role changes, and creating users.
- Task deletion is permanent.

## Authorization note

JWT claims include the user ID and role. Controllers require authentication, and the user-management controller requires the `Admin` role. Task queries are scoped to the authenticated user unless the principal has the Admin role. The same scoped query is used by task reads, updates, and deletes, so changing an ID cannot access another user's task; denied task access returns `403 Forbidden`.

## Architecture and middleware

The backend uses a layered clean architecture:

- **API layer**: controllers, JWT authentication configuration, CORS, OpenAPI, and HTTP request handling.
- **Application layer**: DTO contracts and service interfaces that define the use cases.
- **Domain layer**: task and user entities plus task status, priority, and user-role enums.
- **Infrastructure layer**: EF Core SQL Server persistence, database migrations, repositories, and application services.
- **Client layer**: React and TypeScript UI components, page flows, validation, and API integration.

The API request pipeline uses HTTPS redirection, the custom `ExceptionHandlingMiddleware`, CORS, JWT authentication, and authorization before mapping controllers. `ExceptionHandlingMiddleware` converts validation errors to `400 Bad Request`, database update failures to `409 Conflict`, and unexpected exceptions to `500 Internal Server Error` while logging server-side failures.

## API

Swagger/OpenAPI is available in development through the generated OpenAPI endpoint. Required routes are:

- `POST /api/auth/login`
- `GET /api/tasks`
- `GET /api/tasks/{id}`
- `POST /api/tasks`
- `PUT /api/tasks/{id}`
- `DELETE /api/tasks/{id}`
- `GET /api/users` (Admin only)
- `POST /api/users` (Admin only)
- `PUT /api/users/{id}/role` (Admin only)
