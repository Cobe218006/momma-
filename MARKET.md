# Open market listings
Approved listings are shown on the Lead Market page from `market.json`.

To add one, open a pull request that appends an object:

    {"approved": true, "kind": "Professional offering", "title": "Short title", "body": "Up to 300 characters, public text only", "city": "Las Vegas, NV"}

Rules: no emails, phone numbers or names of private individuals in the file. The owner reviews and merges. The Checks workflow rejects a file that breaks these rules.
