# Data Model: Retire "Sustentabilidad"

No domain entity: the feature reads and shows no data (spec Key Entities: none).

The only structure is one Next redirect rule (framework type `Redirect` from `next`):

| Field | Value | Rule |
| --- | --- | --- |
| `source` | `"/sustentabilidad"` | exact path; no params, so `/sustentabilidad/x` does not match (FR-004) |
| `destination` | `"/apoyo-social"` | must not match any redirect source (no loop) |
| `permanent` | `true` | 308 (FR-001, research R1) |

No state transitions.
