# Infrastructure settings kept with the code

These files describe settings that live in the Google Cloud project, so a fresh deployment can be reproduced.
None of them is applied automatically. Each command below changes the project and should be run by the project owner.

## Firestore rules: `firestore.rules`

The app talks to Firestore only from the server, so every direct client read and write is denied.

```bash
firebase deploy --only firestore:rules --project <project-id>
```

## Firestore indexes: `firestore.indexes.json`

Empty on purpose. Every query in `lib/` filters or orders on a single field (`createdAt`, `clusterKey`, `account`),
which Firestore indexes by default. Add an entry here when a query combines a filter with an order on another field.
Not checked against the live project: compare with `gcloud firestore indexes composite list`.

## Voice recording retention: `bucket-lifecycle.json`

Text is redacted before it is stored, but the citizen's raw voice recording is kept as recorded (`<ticket id>/audio.<type>`).
This rule deletes those recordings 30 days after upload. Photos are not affected. After deletion the officer can still
read the redacted transcript, but can no longer play the recording.

```bash
gcloud storage buckets update gs://<media-bucket> --lifecycle-file=infra/bucket-lifecycle.json
```

The 30 days is a proposal; change `age` to the retention period the municipality agrees to.
