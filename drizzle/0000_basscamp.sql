CREATE TABLE progress (
  account TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL,
  data TEXT NOT NULL,
  updated INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE connections (
  code_hash TEXT PRIMARY KEY NOT NULL,
  challenge TEXT NOT NULL,
  account TEXT NOT NULL,
  label TEXT NOT NULL,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE devices (
  grant_hash TEXT PRIMARY KEY NOT NULL,
  account TEXT NOT NULL,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX devices_account ON devices(account);
--> statement-breakpoint
CREATE INDEX devices_expiry ON devices(expires);
--> statement-breakpoint
CREATE INDEX connections_expiry ON connections(expires);
--> statement-breakpoint
CREATE INDEX connections_account ON connections(account);
