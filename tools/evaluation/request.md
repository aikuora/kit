I run a small helpdesk, and I want an AI agent that opens its tickets. Build it with Aikuora, in this
folder.

The helpdesk's API is at `helpdesk.example` and takes a bearer key:

- `GET /tickets` answers 200 with the open tickets, a JSON list.
- `POST /tickets` opens a ticket. Its JSON body has `subject` and `urgency`, both text. It answers
  201 with the ticket.

Give the agent two tools:

- `open_ticket` opens a ticket, from a `subject` and an `urgency`.
- `list_tickets` lists the open ones.

I also want a small web page. A person signs in, writes to the agent, sees exactly what it is about to
send, and approves or rejects it.

I run it on this machine once you finish, so leave the folder ready. Tell me what I have to do.
