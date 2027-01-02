import type { paths } from "./generatedSchema";

export type OverviewResponse =
    paths["/api/overview"]["get"]["responses"][200]["content"]["application/json"];

export type OperatorCard = OverviewResponse["operatorCard"];

export type PinnedRepository = OverviewResponse["pinnedRepositories"][number];
