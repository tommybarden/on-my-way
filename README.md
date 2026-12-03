# On My Way - Emergency Response Acknowledgment App

This is a web-based application designed for firefighters and emergency responders to acknowledge their response to an
emergency. The app allows responders to indicate their availability and estimated arrival time, providing a real-time
overview for the team.

## Features

- Real-time acknowledgment of emergency response
- User authentication with Supabase
- Live updates using WebSockets technology
- Admin interface for managing users
- Server-Side Rendering (SSR) to ensure up-to-date data

## Getting Started

To use this app, you need:

- A Supabase account with a configured database
- (Optional) A Vercel account for easy deployment

### Setup Instructions

1. **Clone the repository**

   ```bash
   git clone https://github.com/tommybarden/on-my-way.git
   cd on-my-way
   ```

2. **Install dependencies**

   ```bash
   yarn install
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Fill in `.env.local`. Each variable is explained in `.env.example`. The Supabase keys are under
   *Project Settings → API* in your Supabase project.

4. **Create the database structure**

   Install the [Supabase CLI](https://supabase.com/docs/guides/cli), then apply the migrations in
   `supabase/migrations` to your own Supabase project:

   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```

   For SMS login, enable the Phone provider under *Authentication → Providers* and configure Twilio.

5. **Add users**

   Users log in with their phone number. Each user has this metadata, which the app sets when you create
   or edit users on the admin page:

   | Field        | Type    | Meaning                          |
   |--------------|---------|----------------------------------|
   | `first_name` | string  | First name                       |
   | `last_name`  | string  | Last name                        |
   | `number`     | string  | Responder number shown in the UI |
   | `truck`      | boolean | Has a truck driving licence      |
   | `smoke`      | boolean | Qualified smoke diver            |

   Create your first user in the Supabase dashboard (*Authentication → Users → Add user*, with a phone
   number and password), then set its metadata there. Add everyone else from the app's admin page.

6. **Run the development server**

   ```bash
   yarn dev
   ```

   The app will be available at [http://localhost:3000](http://localhost:3000).

### Local development with demo data

To run Supabase locally with demo data instead of a hosted project:

```bash
yarn supabase start
```

The local database is seeded from `supabase/seed.example.sql`: three fictional users and about 40
finished alarms from the last ~16 months, with responses, so the dashboard statistics have something
to show. The alarm dates are relative to the moment the seed is loaded.

Point `NEXT_PUBLIC_SUPABASE_URL` and the keys in `.env.local` at the values `supabase start` prints, then
log in with phone number `3580000000001` and password `OMW`. `yarn supabase db reset` rebuilds the local
database from the migrations and the demo seed.

### Dev container

The repository includes a dev container (`.devcontainer/`) with Node 22, yarn and Docker, so nothing
but Docker needs to be installed on your machine. Open the folder in VS Code and choose
*Reopen in Container* (JetBrains IDEs and the `devcontainer` CLI work too). Dependencies are installed
when the container is created.

Inside the container, use the project's Supabase CLI through yarn:

```bash
yarn supabase start
yarn dev
```

Ports 3000 (app), 54321 (Supabase API) and 54323 (Studio) are forwarded to your machine,
so the local URLs above work unchanged. `.env.local` is read from the project folder as usual.

## Deployment

For deployment, you can use Vercel:

1. Push your repository to GitHub.
2. Go to [Vercel](https://vercel.com/) and create a new project.
3. Link your GitHub repository.
4. Add the required environment variables in the Vercel settings.
5. Deploy your application.

## License

License: Volunteer License v1.0 — Free for volunteer/non-profit use. Contact tommy@dalkarby.com for commercial licensing.

## Feedback and Contributions

If you have suggestions or encounter issues, feel free to open an issue or contribute via pull requests.

