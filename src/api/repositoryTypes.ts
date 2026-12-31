import type { paths } from "./generatedSchema";

export type RepositoryDossier =
    paths["/api/repositories/{slug}"]["get"]["responses"][200]["content"]["application/json"];

export type RepositoryPullRequest = RepositoryDossier["pullRequests"][number];

export type RepositoryCommit = RepositoryDossier["commits"][number];
