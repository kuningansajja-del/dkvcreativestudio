# Phase 5 · Creative Project Management & Digital Portfolio

This Phase 5 implementation provides six creative-project templates and a portfolio workflow. Source and deployment requirements are documented in the repository at `docs/PHASE5_PROJECTS_PORTFOLIO.md`.

## Project types

- Individual photography
- Photojournalism
- Product photography
- Group short film
- Individual videography
- Group live streaming

Each project creates five stages with separate deadlines, crew roles/responsibilities, private process evidence, teacher review/revisions, a storyboard builder, shot list, production tasks/schedule, individual and team/project assessment, individual/team reflection, and a student presentation.

## Portfolio and publication

A project owner can prepare a private portfolio draft after production. Every member must separately opt in to public showcase. Project completion, approved stages, process evidence, team and individual assessment, reflections, presentation, cover, and rights confirmation are checked before review. A class teacher must approve the portfolio and then take a separate publish action. Approval alone does not make an entry public. Members can revoke consent; the published entry is automatically withdrawn. A teacher can also unpublish.

The public page receives only a limited allowlist of published metadata and a short-lived signed cover URL. Project files, student identifiers, private descriptions, planning, evidence, assessment, and reflection remain private.

## Deployment status and safety

This is source documentation, not proof of a live backend. The SQL migration and Edge Function must be reviewed, applied/deployed, and tested in a disposable Supabase staging project before school use. File type and size rules validate declared metadata, not file bytes; they do not replace malware scanning, content moderation, copyright/subject releases, guardian consent, or the school's privacy review. See the repository's Phase 5 QA checklist for deployment and acceptance steps.
