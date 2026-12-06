# Firestore Database Structure

## Doggy Care Hub - Smart Dog Care & Vaccination Recommendation System



### 1. Introduction



This document describes the Cloud Firestore database structure

for the Doggy Care Hub web application.



The system uses Firebase Authentication to manage user

authentication and Cloud Firestore to store application data.



The database structure is designed to support user profiles,

dog profiles, breed information, vaccination records,

nutrition recommendations, health guidance, preventive care,

health records, reminders and administrative activities.



### 2. Database Overview



Database: Cloud Firestore



Database Type: NoSQL Document Database



Main Collections:



1\. users

2\. dogs

3\. breeds

4\. vaccinationGuides

5\. vaccinationRecords

6\. nutritionGuides

7\. healthGuides

8\. preventiveCareGuides

9\. healthRecords

10\. reminders

11\. adminAuditLogs



### 3. Collection Structures



#### 3.1 users



Purpose:

Stores registered user profiles, account information,

user roles and notification preferences.



Document ID:

Firebase Authentication UID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| fullName | String | User's full name |

| email | String | User's email address |

| phone | String | User's phone number |

| location | String | User's location |

| role | String | user or admin |

| status | String | active or inactive |

| notifications | Map | Notification preferences |

| notifications.vaccination | Boolean | Vaccination notifications |

| notifications.reminders | Boolean | Reminder notifications |

| notifications.careTips | Boolean | General care tip notifications |

| createdAt | Timestamp | Account creation date |

| updatedAt | Timestamp | Last updated date |



Note:

Passwords are managed by Firebase Authentication.

Passwords must not be stored in Firestore.



#### 3.2 dogs



Purpose:

Stores dog profiles belonging to registered users.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| ownerUid | String | Firebase UID of the owner |

| name | String | Dog's name |

| breedId | String | Reference to breeds document |

| breedName | String | Dog breed name |

| dateOfBirth | Timestamp / Null | Dog's date of birth |

| estimatedAgeMonths | Number / Null | Estimated age in months |

| gender | String | Male or Female |

| weightKg | Number | Dog's weight in kilograms |

| healthStatus | String | General health status |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



Note:

The application should use dateOfBirth when the exact

date of birth is available. estimatedAgeMonths can be

used when the exact date of birth is unknown.



The frontend should collect weight as a numeric value

in kilograms.



#### 3.3 breeds



Purpose:

Stores dog breed information managed by administrators.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| name | String | Breed name |

| size | String | Small, Medium or Large |

| temperament | String | Breed temperament |

| lifespan | String | Expected lifespan |

| care | String | General breed care information |

| isActive | Boolean | Whether the breed is active |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



#### 3.4 vaccinationGuides



Purpose:

Stores approved vaccination information and guidance.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| vaccineName | String | Name of the vaccine |

| description | String | Vaccination information |

| recommendedAgeMonths | Number | Recommended age in months |

| boosterIntervalMonths | Number | Booster interval in months |

| applicableBreedIds | Array | Applicable breed document IDs |

| isActive | Boolean | Whether the guide is active |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



Note:

Vaccination schedules and intervals must be based on

approved guidance and reviewed by qualified veterinary

professionals.



#### 3.5 vaccinationRecords



Purpose:

Stores vaccination records belonging to individual dogs.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| ownerUid | String | Firebase UID of the owner |

| dogId | String | Related dog document ID |

| guideId | String / Null | Related vaccination guide ID |

| vaccineName | String | Name of the vaccine |

| dateGiven | Timestamp / Null | Actual date vaccination was given |

| scheduledDate | Timestamp / Null | Planned vaccination date |

| nextDueDate | Timestamp / Null | Next vaccination due date |

| status | String | upcoming or completed |

| notes | String | Additional notes |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



Note:

Overdue status should be calculated using the relevant

date and current date. It does not need to be stored as

a separate permanent status.



#### 3.6 nutritionGuides



Purpose:

Stores approved nutrition guidance and food recommendations.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| title | String | Nutrition guide title |

| description | String | Nutrition information |

| applicableAgeStages | Array | Applicable age stages |

| applicableBreedIds | Array | Applicable breed document IDs |

| healthConditions | Array | Relevant health conditions |

| dailyFoodMinGrams | Number | Minimum daily food amount in grams |

| dailyFoodMaxGrams | Number | Maximum daily food amount in grams |

| minMealsPerDay | Number | Minimum meals per day |

| maxMealsPerDay | Number | Maximum meals per day |

| recommendedFoods | Array | Recommended food items |

| foodsToAvoid | Array | Foods to avoid |

| isActive | Boolean | Whether the guide is active |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



Note:

Nutrition recommendations must use approved information.

Food amounts are general guidance and should not replace

individual veterinary dietary advice.



#### 3.7 healthGuides



Purpose:

Stores general dog health information and educational guidance.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| title | String | Guidance title |

| category | String | Guidance category |

| description | String | Guidance description |

| tips | Array | Helpful care tips |

| keywords | Array | Search keywords |

| iconKey | String | Optional frontend icon identifier |

| isActive | Boolean | Whether the guide is active |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



#### 3.8 preventiveCareGuides



Purpose:

Stores preventive care information and recommendations

for dogs.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| title | String | Preventive care title |

| category | String | Preventive care category |

| description | String | Guidance description |

| applicableAgeStages | Array | Applicable age stages |

| applicableBreedIds | Array | Applicable breed document IDs |

| healthConditions | Array | Relevant health conditions |

| tips | Array | Preventive care tips |

| isActive | Boolean | Whether the guide is active |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



#### 3.9 healthRecords



Purpose:

Stores health history and health-related records

belonging to individual dogs.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| ownerUid | String | Firebase UID of the owner |

| dogId | String | Related dog document ID |

| recordDate | Timestamp | Health record date |

| category | String | Health record category |

| title | String | Health record title |

| description | String | Health record description |

| notes | String | Additional notes |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



#### 3.10 reminders



Purpose:

Stores reminders for dog-care activities.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| ownerUid | String | Firebase UID of the owner |

| dogId | String | Related dog document ID |

| title | String | Reminder title |

| scheduledAt | Timestamp | Reminder date and time |

| type | String | Reminder type |

| completed | Boolean | Whether the reminder is completed |

| completedAt | Timestamp / Null | Completion date and time |

| lastNotifiedAt | Timestamp / Null | Last notification date and time |

| createdAt | Timestamp | Record creation date |

| updatedAt | Timestamp | Last updated date |



#### 3.11 adminAuditLogs



Purpose:

Stores important administrative activities for auditing.



Document ID:

Automatically generated Firestore document ID.



Fields:



| Field | Data Type | Description |

|---|---|---|

| adminUid | String | Firebase UID of the administrator |

| action | String | Administrative action |

| targetCollection | String | Collection affected |

| targetDocumentId | String | Document affected |

| description | String | Description of the action |

| createdAt | Timestamp | Date and time of the action |



### 4. Database Relationships



Firestore is a NoSQL document database. Relationships

are maintained using document IDs and Firebase UIDs.



Main relationships:



1\. One user can have multiple dogs.

2\. Each dog belongs to one user.

3\. One breed can be associated with multiple dogs.

4\. One dog can have multiple vaccination records.

5\. One dog can have multiple health records.

6\. One dog can have multiple reminders.

7\. Vaccination records can reference vaccination guides.

8\. Dog profiles can reference breed documents.

9\. Nutrition, health and preventive care guides are

&#x20;  maintained by administrators and used to provide

&#x20;  relevant guidance to users.



Relationship fields:



\- dogs.ownerUid references users document ID.

\- dogs.breedId references breeds document ID.

\- vaccinationRecords.ownerUid references users document ID.

\- vaccinationRecords.dogId references dogs document ID.

\- vaccinationRecords.guideId references vaccinationGuides document ID.

\- healthRecords.ownerUid references users document ID.

\- healthRecords.dogId references dogs document ID.

\- reminders.ownerUid references users document ID.

\- reminders.dogId references dogs document ID.



### 5. Data Management Guidelines



1\. Firebase Authentication manages user passwords.

2\. User document IDs must match Firebase Authentication UIDs.

3\. Each user's dog records must contain the correct ownerUid.

4\. User-owned records must be associated with the correct dogId.

5\. Admin-managed information must have an active/inactive status.

6\. Important administrative changes should be recorded in adminAuditLogs.

7\. Destructive operations should require confirmation.

8\. Firestore security rules must prevent users from accessing

&#x20;  or modifying another user's private records.

9\. Date and time values should use Firestore Timestamp fields.

10\. Sensitive configuration values must not be stored in

&#x20;   publicly accessible database documents.



### 6. Initial Database Setup Notes



Firestore collections are created when the first document

is added to a collection.



The proposed collection structure should be followed

when implementing the backend operations.



Initial documents should be added only after verifying

the database configuration and access requirements.



### 7. Future Backend Implementation



The following tasks will be implemented in subsequent

backend milestones:



\- Firestore security rules.

\- User authentication integration.

\- User profile management.

\- Dog profile CRUD operations.

\- Vaccination record management.

\- Health record management.

\- Reminder management.

\- Admin content management.

\- Personalized recommendation logic.

\- Required Firestore indexes.



AI assistant conversation history is not included in

the initial database structure because the current

frontend uses temporary sample responses.



### 8. Conclusion



This database structure provides the foundation for

the Doggy Care Hub application.



It supports the main functional requirements while

allowing future backend development and improvements.
