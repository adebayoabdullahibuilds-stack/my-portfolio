import { defineConfig } from "vite";
import { buildJournal, getJournalPreview } from "./scripts/build-journal.mjs";

export default defineConfig({
  plugins: [
    {
      name: "engineering-journal",
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          try {
            const { path, html } = await getJournalPreview(request.url || "/");
            if (html !== null) {
              response.statusCode = 200;
              response.setHeader("Content-Type", "text/html; charset=utf-8");
              response.end(html);
              return;
            }
            if (path.startsWith("/journal/")) {
              const { html: notFound } = await getJournalPreview("/journal/__not_found__");
              response.statusCode = 404;
              response.setHeader("Content-Type", "text/html; charset=utf-8");
              response.end(notFound);
              return;
            }
          } catch (error) {
            next(error);
            return;
          }
          next();
        });
      },
      async closeBundle() {
        await buildJournal("dist");
      },
    },
  ],
});
