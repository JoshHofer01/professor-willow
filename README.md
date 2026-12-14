# Professorwillow.me

ProfessorWillow is a web application designed to become the go-to Pokemon GO companion. Currently, it helps track live and upcoming events, discover Pokémon, and more.

### Key Features

- **Dashboard:** Brings together key areas of the site in a modern, responsive dashboard to show information a Pokemon GO player would find most useful at a glance, such as a *live events carousel*, pills for the *closest upcoming events*, a section for Pokemon with *boosted shiny rates*, and more.
- **Customizable dashboard:** Press *Customize* (or press and hold a card on a phone) to add, remove and drag cards around. Extra cards include *This Week*, *Next Spotlight Hour*, *Hundo CPs*, *Egg Pool*, *Team GO Rocket* and *Promo Codes*. Layouts are saved in the browser.
- **Egg Pool & Team GO Rocket:** Pages for what hatches from each egg distance, and every Rocket line-up with the shadow Pokemon you can catch.
- **Event Tracking:** View live, upcoming, and completed events in a clean and organized interface, including dedicated pages for each event.
- **Pokédex:** Browse all Pokemon currently in Pokemon GO with filters for Pokemon type and generation.
- **Responsive Design:** Mobile-first design and a dashboard grid that will neatly resize for all common screen types.

<hr></hr>

## Running ProfessorWillow locally

To get a local copy up and running, follow these simple steps.

### Prerequisites

Make sure you have Node.js and npm installed.

- npm
  ```sh
  npm install npm@latest -g
  ```

### Installation

1. Clone the repo
   ```sh
   git clone https://github.com/JoshHofer01/professor-willow.git
   ```
2. Install NPM packages
   ```sh
   npm install
   ```

### Running the Application

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Available Scripts

In the project directory, you can run:

- `npm run dev`: Runs the app in development mode.
- `npm run build`: Builds the app for production.
- `npm run start`: Starts a production server.
- `npm run lint`: Lints the project with ESLint.
- `npm run typecheck`: Generates Next.js route types and type-checks the project.
- `npm run test`: Runs the unit tests once (Vitest + React Testing Library).
- `npm run test:watch`: Re-runs the tests as files change.
- `npm run test:coverage`: Runs the tests with a coverage report in `coverage/`.
- `npm run pokemon:index`: A custom script to process and index Pokémon data.

### Testing

Tests sit next to the code they cover as `*.test.ts(x)`; shared setup, mocks and API fixtures live in `test/`. The tests never call the real APIs: `fetch` is stubbed, and any request a test hasn't mocked fails. They need Node.js 22.12 or newer (the app itself runs on 20.9+).

CI (`.github/workflows/ci.yml`) runs lint, typecheck and the tests on every push to `main` and on pull requests.

<hr></hr>

### Built With

- [Next.js](https://nextjs.org/)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Sentry](https://sentry.io/)

### Built On

- [Hetzner](https://www.hetzner.com/)
- [Coolify](https://coolify.io/)
- [Cloudflare](https://www.cloudflare.com/en-gb/)

<hr></hr>

### Disclaimers
This project is a non-commercial, educational, and fan-made creation. It is not affiliated with, endorsed by, or connected to Nintendo, The Pokémon Company, Niantic, Scopely or any of their affiliates or partners.

ProfessorWillow is designed as a Fair Use project to become a Pokemon GO companion site. We believe professorwillow.me constitutes a fair use of any such copyrighted material as the material on this site is distributed without profit to those who have expressed a prior interest in receiving the included information for research and educational purposes.

#### APIs

- [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck/): Event Data
- [leak-duck](https://github.com/pokelitee/leak-duck): Event bonus text, used to find Pokemon with boosted shiny odds
- [pokemon-go-api](https://github.com/pokemon-go-api/pokemon-go-api): Pokemon & Pokedex Data

Event data from ScrapedDuck and leak-duck comes from [LeekDuck.com](https://leekduck.com).

#### Boosted shinies

The Boosted Shinies card reads boosts from the event feeds: Community Day spawns, and every event bonus such as "Increased chance to encounter Shiny Blitzle". `data/boostedShinies.json` ships empty. Add an entry there only for a boost the feeds miss, with `dexNr`, `name`, `startDate` and `endDate` (offset-less dates are the player's local time).
