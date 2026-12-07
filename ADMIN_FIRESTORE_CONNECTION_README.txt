DOGGY CARE HUB - ADMIN FIRESTORE CONNECTION UPDATE

Copy/extract the files in this ZIP over the existing project root. The archive keeps the same relative paths.

CONNECTED ADMIN PAGES AND COLLECTIONS
- Admin Dashboard: reads users, users/{uid}/dogs, breeds, and vaccinationRecords for the summary cards.
- Dog Breeds: breeds
- Vaccinations: vaccinationGuides
- Nutrition: nutritionGuides
- Health Information: healthGuides
- Preventive Care: preventiveCareGuides
- System Content: systemContent (this page was already connected in the supplied source and was left unchanged).

The five content-management pages use real-time Firestore listeners. Add, Edit, Delete, and Published/Draft changes are saved to Firestore. Existing sample entries are written only when the related collection is empty; existing Firestore data is not overwritten.

IMPORTANT FIRESTORE RULES STEP
The updated firestore.rules file gives Admin read access to vaccinationRecords so the Dashboard can count them. Publish the updated rules in Firebase Console:
1. Open Firebase Console > your project > Firestore Database > Rules.
2. Replace the rules editor content with the updated firestore.rules file from this ZIP.
3. Click Publish.

The other five content collections already had Admin write permissions in the supplied rules. Admin pages still require the signed-in Admin account to have an active users/{uid} document with role: "admin".

NO .env / Firebase credentials are included. Keep your existing .env.local file unchanged. User-side pages and other project features have not been modified.
