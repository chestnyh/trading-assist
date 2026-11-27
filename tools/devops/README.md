# devops

Provisions the infrastructure and deploys the apps. It's built so that any tool
(Terraform, ECR, the way apps run) can be swapped without touching the deployment logic.

## Elements

The system is deployed as **elements**, listed in `config/<env>.json` in the order they
go live. Each element has a `kind`, and each kind has its own deployer:

| Kind | Example | Build | Release | Run |
|---|---|---|---|---|
| `migration` | `database` | – | – | Run the migration command |
| `container-service` | `auto-trader`, `log-stream` | `docker build` → `<name>:<version>` | Push to ECR | Start in the container runtime |
| `static-site` | `user-control-panel` | `nx build` | Upload to `s3://…/releases/<version>/` | Copy to `live/`, clear CloudFront cache |

Settings next to `name` and `kind` are read by that kind's deployer, e.g. `dockerfile`.

## Pipeline

| Stage | What it does | When it runs |
|---|---|---|
| 0. Provision | Creates or updates the infrastructure | When infrastructure code changes |
| 1. Build | Every element builds its artifact for a version | Every commit / pull request |
| 2. Release | Every element stores its artifact; releases never change | On merge |
| 3. Run | Every element makes a released version live | Every deploy; rollback = an older version |

`deploy` runs Build → Release → Run. Before any stage starts, every element's deployer
checks it can do the stages asked, so a pipeline doesn't stop halfway.

Rollback doesn't reverse database migrations, so older code must work with the current schema.

## Architecture

Ports & adapters: the pipeline depends on interfaces, and each tool is one
implementation behind them.

```
src/
├── core/                    # tool-independent; may not import adapters or AWS/CLI code (lint-enforced)
│   ├── models/              # Environment, ElementDefinition, InfraOutputs (the provisioning → deploy contract)
│   ├── ports/               # InfrastructureProvisioner, ElementDeployer
│   └── use-cases/           # provision, build, release, run, deploy, rollback
├── adapters/
│   ├── provisioning/terraform/
│   └── deployers/           # one per element kind
│       ├── container-service/   # + its own tools: Docker builder, ECR registry, runtime (not chosen yet)
│       ├── static-site/         # Nx build, S3, CloudFront
│       └── migration/
├── composition-root.ts      # the only place that knows adapters; picks them from config
├── shared/                  # helpers for adapters (command runner, paths)
└── cli/                     # entry points for the Nx targets
config/<env>.json            # elements of the environment and which tools to use
infrastructure/terraform/    # bootstrap/, modules/ (ecr, static-site), environments/<env>/
```

**`InfraOutputs` is the contract.** Deployers never read Terraform output directly. The
Terraform adapter maps its outputs (`registry_url`, `repositories`, `static_sites`) to
`InfraOutputs`, and a different provisioner only has to return the same shape. Terraform
reads the element list from `config/<env>.json` too, so each element is listed once.

### Extending

- **New kind of element** (e.g. a Lambda function): add a deployer under
  `src/adapters/deployers/<kind>/`, register it in `composition-root.ts`, and add the
  infrastructure it needs plus its section in `InfraOutputs`.
- **New tool for an existing kind** (e.g. GHCR instead of ECR): implement that kind's
  tool interface, register it, and select it under `adapters` in `config/<env>.json`.
- **New provisioner** (e.g. Pulumi): implement `InfrastructureProvisioner` returning the
  same `InfraOutputs`.

The core, the CLI and CI stay as they are.

## Usage

AWS credentials come from the default chain, e.g. `export AWS_PROFILE=<profile>`.
Static sites also need the AWS CLI. Without `--version`, the current git commit is used.

```bash
pnpm nx run devops:provision --env=dev [--apply]              # 0. Provision
pnpm nx run devops:build-artifacts --env=dev --version=1.4.0  # 1. Build
pnpm nx run devops:release --env=dev --version=1.4.0          # 2. Release (after build, same machine)
pnpm nx run devops:run --env=dev --version=1.4.0              # 3. Run
pnpm nx run devops:deploy --env=dev                           # 1 → 2 → 3
pnpm nx run devops:rollback --env=dev --version=1.3.2         # Run an older release
pnpm nx test devops
```

Container services can build and release, but can't run until a container runtime is
added (EC2 + Docker Compose, or ECS) and set as `adapters.containerRuntime`. Until then,
`run`, `deploy` and `rollback` stop before doing anything.

## First-time setup

1. Create the state bucket (once, local state):
   ```bash
   cd tools/devops/infrastructure/terraform/bootstrap
   terraform init
   terraform apply -var="state_bucket_name=<globally-unique-name>"
   ```
2. Put the bucket name into `infrastructure/terraform/environments/dev/backend.hcl`.
3. `pnpm nx run devops:provision --env=dev --apply`

## Adding an environment

Copy `config/dev.json` and `infrastructure/terraform/environments/dev/` to the new name,
then change `name`, `local.environment` and the state `key` in `backend.hcl`.
