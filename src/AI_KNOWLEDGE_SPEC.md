# Oxyyra AI Knowledge Specification

## Scope

The client-supplied moderation guide and example conversations form one protected
platform knowledge base. They are not editable by subscribed users and must
never be downloaded directly by the dashboard or Chrome extension.

Only trusted server-side code may retrieve these records when assembling a reply
generation request.

## Source inventory

- 22-page chat moderation guide
- 10 supplied practice conversations in the text example collection
- 5 additional sample conversations in the guide

The original files and generated private import data are excluded from Git.

## Rule precedence

1. Safety and hard rules
2. Platform-specific hard rules
3. Conversation and persona facts
4. Style rules
5. Strategy rules
6. Retrieved response examples
7. Moderator adjustment request

Lower-ranked material must never override higher-ranked rules.

## Hard-rule themes

- Never create, encourage, or continue sexual content involving anyone under 18.
- Never provide personal or off-platform contact information.
- Never arrange or promise an in-person meeting.
- Never contradict established conversation or persona facts.
- Respect platform-specific message length and prohibited-term requirements.
- Use no ellipses or "hmm", no more than one emoji, and no more than two
  questions.
- Include one relevant open-ended question unless a safety refusal requires a
  brief boundary-first response.
- Do not exploit medical, financial, or emotional distress to pressure spending.
- Never automatically send a generated message.

## Style themes

- Clear, natural, engaging English
- Tone-matched to the current conversation
- Specific acknowledgement of the latest message
- Varied phrasing without repetitive templates
- Persona-consistent language and facts
- Adult flirtation only in clearly adult, consensual contexts

## Strategy themes

- Read and use at least the latest five relevant messages.
- Ask a topical open-ended question that moves the conversation forward.
- Keep contact and meeting requests on-platform without offering real-world
  contact or arrangements.
- Preserve continuity between moderators.
- Use emotional engagement sparingly and never coercively.

## Retrieval metadata

Every approved example stores:

- Incoming message
- Relevant previous context
- Approved response
- Persona
- Tone
- Category
- Tags
- Risk classification
- Notes describing why the response works

Semantic embeddings will be added only after the embedding model and vector
dimension are selected.
