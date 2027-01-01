import { defineRailway, postgres, project, service, volume } from "railway/iac";

export default defineRailway(() => {
  const Postgres = postgres("Postgres", { region: "sfo" });
  Postgres.deploy = { multiRegionConfig: { sfo: { numReplicas: 1 } } };
  Postgres.networking = { privateNetworkEndpoint: "postgres", tcpProxies: { "5432": {} } };
  const postgresVolume = volume("postgres-volume", { alerts: { usage: { "100": {}, "80": {}, "95": {} } }, allowOnlineResize: true, region: "sfo", sizeMB: 500 });
  const frontend = service("frontend", {
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    replicas: { "sfo": 1 },
    domains: ["www.fcsc.accms.gov.et"],
  });
  const backend = service("backend", {
    rootDirectory: "backend",
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    replicas: { "sfo": 1 },
  });

  return project("accm", {
    variables: { managed: false },
    resources: [frontend, Postgres, backend, postgresVolume],
  });
});
