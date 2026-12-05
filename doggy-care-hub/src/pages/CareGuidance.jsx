import { useMemo, useState, useEffect } from "react";
import {
  Search,
  Heart,
  ShieldCheck,
  Utensils,
  Dumbbell,
  Bath,
  Stethoscope,
  BookOpen,
  PawPrint,
  AlertTriangle,
} from "lucide-react";

import { db } from "../firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

const iconMap = {
  heart: Heart,
  shield: ShieldCheck,
  shieldcheck: ShieldCheck,
  vaccination: ShieldCheck,
  nutrition: Utensils,
  food: Utensils,
  exercise: Dumbbell,
  grooming: Bath,
  hygiene: Bath,
  health: Stethoscope,
  medical: Stethoscope,
  dental: Heart,
};

function getIcon(iconKey) {
  const key = String(iconKey || "").toLowerCase();
  return iconMap[key] || BookOpen;
}

function CareGuidance() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [guidanceItems, setGuidanceItems] = useState([]);
  const [preventiveItems, setPreventiveItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadGuidance() {
      try {
        const [healthSnapshot, preventiveSnapshot] = await Promise.all([
          getDocs(
            query(
              collection(db, "healthGuides"),
              where("isActive", "==", true)
            )
          ),
          getDocs(
            query(
              collection(db, "preventiveCareGuides"),
              where("isActive", "==", true)
            )
          ),
        ]);

        setGuidanceItems(
          healthSnapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );

        setPreventiveItems(
          preventiveSnapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
      } catch (err) {
        console.error("Care guidance loading error:", err);
        setError("Unable to load care guidance. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadGuidance();
  }, []);

  const categories = [
    "All",
    ...new Set(guidanceItems.map((item) => item.category).filter(Boolean)),
  ];

  const filteredGuidance = useMemo(() => {
    return guidanceItems.filter((item) => {
      const matchesCategory =
        activeCategory === "All" || item.category === activeCategory;

      const searchText = [
        item.title,
        item.description,
        item.category,
        ...(Array.isArray(item.keywords) ? item.keywords : []),
      ].join(" ").toLowerCase();

      return matchesCategory && searchText.includes(searchTerm.trim().toLowerCase());
    });
  }, [guidanceItems, activeCategory, searchTerm]);

  if (loading) {
    return <div className="care-guidance-page"><p>Loading health guidance...</p></div>;
  }

  if (error) {
    return <div className="care-guidance-page"><p role="alert">{error}</p></div>;
  }

  return (
    <div className="care-guidance-page">
      <div className="care-guidance-header">
        <div>
          <span className="care-guidance-eyebrow">
            <PawPrint size={16} /> DOGGY CARE HUB
          </span>
          <h1>Health Guidance</h1>
          <p>
            Helpful information and recommendations to support your dog's
            everyday health and well-being.
          </p>
        </div>
      </div>

      <section className="care-guidance-intro">
        <div className="care-guidance-intro-content">
          <span className="care-guidance-tag">CARE STARTS WITH KNOWLEDGE</span>
          <h2>Give your dog the care they deserve.</h2>
          <p>
            Explore practical guidance on nutrition, exercise, hygiene and
            preventive care to help you build healthy routines for your dog.
          </p>
        </div>
        <div className="care-guidance-intro-icon">
          <Heart size={76} strokeWidth={1.4} />
        </div>
      </section>

      <section className="preventive-section">
        <div className="care-section-heading">
          <div>
            <h2>Preventive Care</h2>
            <p>Simple practices that support your dog's long-term well-being.</p>
          </div>
        </div>

        <div className="preventive-grid">
          {preventiveItems.map((item) => {
            const Icon = getIcon(item.iconKey);

            return (
              <div className="preventive-card" key={item.id}>
                <div className="preventive-icon">
                  <Icon size={22} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            );
          })}
          {preventiveItems.length === 0 && (
            <p>No active preventive-care guidance is currently available.</p>
          )}
        </div>
      </section>

      <section className="guidance-library-section">
        <div className="care-section-heading">
          <div>
            <h2>Explore Health Topics</h2>
            <p>Browse useful guidance for your dog's daily care.</p>
          </div>
          <span className="guidance-count">{filteredGuidance.length} topics</span>
        </div>

        <div className="guidance-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search health topics..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className="guidance-categories">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={activeCategory === category ? "active" : ""}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="guidance-grid">
          {filteredGuidance.length > 0 ? (
            filteredGuidance.map((item) => {
              const Icon = getIcon(item.iconKey);
              const tips = Array.isArray(item.tips) ? item.tips : [];

              return (
                <article className="guidance-card" key={item.id}>
                  <div className="guidance-card-top">
                    <div className="guidance-card-icon">
                      <Icon size={23} />
                    </div>
                    <span className="guidance-category-label">{item.category}</span>
                  </div>

                  <h3>{item.title}</h3>
                  <p className="guidance-description">{item.description}</p>

                  {tips.length > 0 && (
                    <div className="guidance-tips">
                      <h4>Helpful Tips</h4>
                      <ul>
                        {tips.map((tip, index) => (
                          <li key={index}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })
          ) : (
            <div className="guidance-empty">
              <BookOpen size={35} />
              <h3>No topics found</h3>
              <p>Try another search term or select a different category.</p>
            </div>
          )}
        </div>
      </section>

      <section className="guidance-disclaimer">
        <AlertTriangle size={22} />
        <div>
          <h3>Important Health Notice</h3>
          <p>
            This information is provided for general educational purposes only.
            It does not replace professional veterinary advice, diagnosis or
            treatment. Contact a qualified veterinarian about health concerns.
          </p>
        </div>
      </section>
    </div>
  );
}

export default CareGuidance;
