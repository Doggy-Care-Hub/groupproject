
import { useEffect, useState } from "react";
import { auth, db } from "../firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

function toText(value) {
  if (typeof value === "string") return value;

  if (value && typeof value === "object") {
    return value.name || value.title || value.label || "";
  }

  return String(value ?? "");
}

function normalize(value) {
  return toText(value).trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeStage(value) {
  const stage = normalize(value);

  if (stage.includes("puppy")) return "puppy";
  if (stage.includes("adult")) return "adult";
  if (stage.includes("senior") || stage.includes("elder")) {
    return "senior";
  }

  return stage;
}

// Determine the dog's age stage from its profile.
function getDogAgeStage(dog) {
  if (!dog) return "";

  // Use an explicitly saved age stage if available.
  if (dog.ageStage) {
    return normalizeStage(dog.ageStage);
  }

  const age = dog.age;

  if (age === null || age === undefined || age === "") {
    return "";
  }

  let ageInMonths;

  if (typeof age === "number") {
    // A numeric age is treated as years.
    ageInMonths = age * 12;
  } else {
    const ageText = String(age).trim().toLowerCase();

    const match = ageText.match(
      /(\d+(?:\.\d+)?)\s*(months?|mos?|mo|m|years?|yrs?|yr|y)\b/i
    );

    if (match) {
      const amount = Number(match[1]);
      const unit = match[2].toLowerCase();

      ageInMonths = unit.startsWith("m")
        ? amount
        : amount * 12;
    } else if (/^\d+(?:\.\d+)?$/.test(ageText)) {
      ageInMonths = Number(ageText) * 12;
    } else {
      return "";
    }
  }

  if (ageInMonths < 12) return "puppy";
  if (ageInMonths >= 84) return "senior";

  return "adult";
}

function getArray(value) {
  if (Array.isArray(value)) {
    return value.map(toText).filter(Boolean);
  }

  return [];
}

function guideSpecificity(guide) {
  return (
    (getArray(guide.applicableBreedIds).length > 0 ? 4 : 0) +
    (getArray(guide.applicableAgeStages).length > 0 ? 2 : 0) +
    (getArray(guide.healthConditions).length > 0 ? 1 : 0)
  );
}

export default function Nutrition() {
  const [dogs, setDogs] = useState([]);
  const [guides, setGuides] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [selectedDogId, setSelectedDogId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadNutritionData() {
      try {
        const uid = auth.currentUser?.uid;

        if (!uid) {
          throw new Error("Please log in to view nutrition guidance.");
        }

        const [dogSnapshot, guideSnapshot, breedSnapshot] =
          await Promise.all([
            getDocs(collection(db, "users", uid, "dogs")),

            getDocs(
              query(
                collection(db, "nutritionGuides"),
                where("isActive", "==", true)
              )
            ),

            getDocs(collection(db, "breeds")),
          ]);

        const dogList = dogSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        const guideList = guideSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        const breedList = breedSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setDogs(dogList);
        setGuides(guideList);
        setBreeds(breedList);
        setSelectedDogId(dogList[0]?.id || "");
      } catch (err) {
        console.error("Nutrition loading error:", err);
        setError(err.message || "Unable to load nutrition information.");
      } finally {
        setLoading(false);
      }
    }

    loadNutritionData();
  }, []);

  const selectedDog = dogs.find(
    (dog) => dog.id === selectedDogId
  );

  // Use the saved breedId, or find it using the breed name.
  const selectedBreedId = selectedDog
    ? selectedDog.breedId ||
      breeds.find(
        (breed) =>
          normalize(breed.name) === normalize(selectedDog.breed)
      )?.id ||
      ""
    : "";

  const selectedAgeStage = getDogAgeStage(selectedDog);

  // Match active guides with the selected dog's profile.
  const matchingGuides = selectedDog
    ? guides.filter((guide) => {
        const breedIds = getArray(guide.applicableBreedIds);
        const ageStages = getArray(guide.applicableAgeStages);
        const guideConditions = getArray(guide.healthConditions);

        const dogConditions = [
          ...getArray(selectedDog.healthConditions),
          ...getArray(selectedDog.healthCondition),
        ].map(normalize);

        // Do not display a completely general guide as personalized guidance.
        const isTargetedGuide =
          breedIds.length > 0 ||
          ageStages.length > 0 ||
          guideConditions.length > 0;

        if (!isTargetedGuide) return false;

        const breedMatches =
          breedIds.length === 0 ||
          (selectedBreedId && breedIds.includes(selectedBreedId));

        const ageMatches =
          ageStages.length === 0 ||
          ageStages.some((stage) => {
            const normalizedStage = normalizeStage(stage);

            return (
              ["all", "any", "all ages", "any age"].includes(
                normalizedStage
              ) ||
              (selectedAgeStage &&
                normalizedStage === selectedAgeStage)
            );
          });

        const healthMatches =
          guideConditions.length === 0 ||
          guideConditions.some((condition) =>
            dogConditions.includes(normalize(condition))
          );

        return breedMatches && ageMatches && healthMatches;
      })
    : [];

  // Prefer the guide with the most specific targeting.
  const guide = [...matchingGuides].sort(
    (a, b) => guideSpecificity(b) - guideSpecificity(a)
  )[0] || null;

  const recommendedFoods = getArray(guide?.recommendedFoods);
  const foodsToAvoid = getArray(guide?.foodsToAvoid);

  if (loading) {
    return (
      <div className="nutrition-page">
        <p>Loading nutrition information...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="nutrition-page">
        <p role="alert">{error}</p>
      </div>
    );
  }

  return (
    <div className="nutrition-page">
      <div className="nutrition-breadcrumb">
        Home <span>&gt;</span> Nutrition
      </div>

      <div className="nutrition-heading">
        <h1>Nutrition Recommendation</h1>
      </div>

      {dogs.length > 0 ? (
        <>
          <div className="nutrition-dog-selector">
            <label htmlFor="nutrition-dog">Select Dog</label>

            <select
              id="nutrition-dog"
              value={selectedDogId}
              onChange={(event) =>
                setSelectedDogId(event.target.value)
              }
            >
              {dogs.map((dog) => (
                <option key={dog.id} value={dog.id}>
                  {dog.name} ({dog.breed || "Breed not provided"})
                </option>
              ))}
            </select>
          </div>

          {selectedDog && (
            <div className="nutrition-cards">
              <section className="nutrition-card">
                <h2>Dog Information</h2>

                <div className="nutrition-card-content">
                  <div className="nutrition-detail-row">
                    <span>Name</span>
                    <strong>{selectedDog.name}</strong>
                  </div>

                  <div className="nutrition-detail-row">
                    <span>Age</span>
                    <strong>{selectedDog.age || "Not provided"}</strong>
                  </div>

                  <div className="nutrition-detail-row">
                    <span>Breed</span>
                    <strong>{selectedDog.breed || "Not provided"}</strong>
                  </div>

                  <div className="nutrition-detail-row">
                    <span>Weight</span>
                    <strong>{selectedDog.weight || "Not provided"}</strong>
                  </div>

                  <div className="nutrition-detail-row">
                    <span>Age Stage</span>
                    <strong>
                      {selectedAgeStage
                        ? selectedAgeStage.charAt(0).toUpperCase() +
                          selectedAgeStage.slice(1)
                        : "Not determined"}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="nutrition-card">
                <h2>Nutrition Guidance</h2>

                <div className="nutrition-card-content">
                  {guide ? (
                    <>
                      <h3>{guide.title || "Nutrition Guidance"}</h3>
                      <p>
                        {guide.description ||
                          "No additional description is available."}
                      </p>
                    </>
                  ) : (
                    <p>
                      No personalized nutrition guidance is currently
                      available for this dog's profile.
                    </p>
                  )}
                </div>
              </section>

              <section className="nutrition-card">
                <h2>Recommended Foods</h2>

                <div className="nutrition-food-list">
                  {recommendedFoods.length > 0 ? (
                    recommendedFoods.map((food, index) => (
                      <div
                        className="nutrition-food-item"
                        key={`${food}-${index}`}
                      >
                        {food}
                      </div>
                    ))
                  ) : (
                    <p>
                      No personalized food recommendations are currently
                      available.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}

          <section className="nutrition-avoid-card">
            <h2>Foods to Avoid</h2>

            <div className="nutrition-avoid-list">
              {foodsToAvoid.length > 0 ? (
                foodsToAvoid.map((food, index) => (
                  <div
                    className="nutrition-avoid-item"
                    key={`${food}-${index}`}
                  >
                    {food}
                  </div>
                ))
              ) : (
                <p>
                  No food avoidance guidance is currently available.
                </p>
              )}
            </div>
          </section>
        </>
      ) : (
        <p>Add a dog profile first to view nutrition guidance.</p>
      )}

      {dogs.length > 0 && guides.length === 0 && (
        <p>
          No active nutrition guide is currently available. Please check
          again later.
        </p>
      )}

      <p className="nutrition-disclaimer">
        These are general educational guidelines, not a calculated feeding
        prescription. Actual food requirements depend on your dog's
        individual needs and health. Consult a veterinarian for
        personalized dietary advice.
      </p>
    </div>
  );
}
