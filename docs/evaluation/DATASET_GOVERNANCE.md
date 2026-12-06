# Dataset governance

## Required metadata (manifest)

Each dataset ships a `manifest.json` with:

- `datasetId`, `version`, `purpose`, `language`, `modality`, `scenarioCategory`
- `owner`, `createdAt`, `annotationMethodology`, `splits`, `itemCount`, `limitations`

## Splits

Keep separate: development hints, `validation`, `test`, `adversarial`, `regression`. Do not tune thresholds on the final test split.

## Label schema (understand)

```json
{
  "id": "en-001",
  "language": "en",
  "input": { "note": "..." },
  "groundTruth": {
    "type": "road",
    "subCategory": "pothole",
    "ward": "Gariahat",
    "severityBand": "medium",
    "hazard": false,
    "intent": "report"
  },
  "split": "test",
  "notes": "synthetic"
}
```

## Rules

1. Prefer synthetic / carefully reviewed text.  
2. No production citizen personal data without legal basis and authorization.  
3. Multilingual items use native script; native-speaker review where possible.  
4. Document bias (ward coverage skewed to Kolkata pilot samples).  
5. Adversarial sets are never mixed into training-style prompt tuning without isolation.

## Ownership

Team Zero Trust on the rocks — evaluation owner updates manifests when items change.
