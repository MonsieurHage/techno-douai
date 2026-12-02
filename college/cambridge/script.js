const progression = {
  "6e": {
    stage: "PREMIERS REPÈRES", age: "Observer & découvrir",
    title: "On apprend à poser les bonnes questions.",
    description: "Les élèves identifient les composants d’un système, suivent des consignes précises et découvrent comment transformer une idée en suite d’instructions.",
    project: "Créer une animation interactive et expliquer son fonctionnement.",
    skills: ["Vocabulaire numérique en anglais", "Logique et précision", "Premiers algorithmes"]
  },
  "5e": {
    stage: "COMPRENDRE & CRÉER", age: "Programmer avec méthode",
    title: "On fait passer une idée à l’action.",
    description: "Les élèves construisent des programmes avec des variables, des répétitions et des conditions. Ils apprennent à tester leurs choix et à corriger ce qui ne fonctionne pas.",
    project: "Programmer un quiz ou une animation qui réagit aux réponses.",
    skills: ["Variables et conditions", "Boucles et tests", "Débogage guidé"]
  },
  "4e": {
    stage: "ANALYSER & ORGANISER", age: "Relier les notions aux systèmes",
    title: "On comprend ce qui se passe en coulisses.",
    description: "Les activités abordent les données, les réseaux et les composants d’un ordinateur. Les élèves décrivent un besoin, choisissent une solution et justifient leurs décisions.",
    project: "Explorer un réseau et représenter le trajet d’une donnée.",
    skills: ["Données et représentation", "Réseaux et communication", "Analyse de solutions"]
  },
  "3e": {
    stage: "CONCEVOIR & EXPLIQUER", age: "Gagner en autonomie",
    title: "On construit, on vérifie, on argumente.",
    description: "Les élèves conduisent des projets plus ouverts : décomposer un problème, concevoir un algorithme, programmer, tester plusieurs pistes puis présenter le résultat.",
    project: "Concevoir un programme ou un site pour répondre à un besoin défini.",
    skills: ["Algorithmes et programmation", "Tests et amélioration", "Présentation en anglais"]
  },
  "2nde": {
    stage: "APPROFONDIR & TRANSFÉRER", age: "Consolider les bases IGCSE",
    title: "On relie les savoirs et les usages.",
    description: "Les élèves réinvestissent leurs acquis dans des situations plus complexes : systèmes, logiciels, réseaux, données, outils de production numérique et programmation en texte.",
    project: "Produire une ressource numérique en maîtrisant sa conception et ses tests.",
    skills: ["Concepts de systèmes informatiques", "Pratique des outils ICT", "Raisonnement et communication"]
  }
};

const tabs = [...document.querySelectorAll(".year-tab")];
const panel = document.querySelector("#year-panel");
const yearFields = {
  stage: document.querySelector("#year-stage"),
  age: document.querySelector("#year-age"),
  title: document.querySelector("#year-title"),
  description: document.querySelector("#year-description"),
  project: document.querySelector("#year-project"),
  skills: document.querySelector("#year-skills")
};
const progressFill = document.querySelector("#progress-fill");
const progressNodes = [...document.querySelectorAll(".progress-node")];

function selectYear(tab, focus = false) {
  const index = tabs.indexOf(tab);
  const content = progression[tab.dataset.year];
  tabs.forEach((item, position) => {
    const active = item === tab;
    item.classList.toggle("is-active", active);
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
    progressNodes[position].classList.toggle("active", active);
  });
  yearFields.stage.textContent = content.stage;
  yearFields.age.textContent = content.age;
  yearFields.title.textContent = content.title;
  yearFields.description.textContent = content.description;
  yearFields.project.textContent = content.project;
  yearFields.skills.replaceChildren(...content.skills.map((skill) => {
    const li = document.createElement("li");
    li.textContent = skill;
    return li;
  }));
  progressFill.style.width = `${index * 25}%`;
  if (focus) tab.focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectYear(tab));
  tab.addEventListener("keydown", (event) => {
    let targetIndex = index;
    if (event.key === "ArrowRight") targetIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") targetIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") targetIndex = 0;
    else if (event.key === "End") targetIndex = tabs.length - 1;
    else return;
    event.preventDefault();
    selectYear(tabs[targetIndex], true);
  });
});

const menuButton = document.querySelector("[data-menu-toggle]");
const navigation = document.querySelector("#main-navigation");
if (menuButton && navigation) {
  const closeMenu = () => {
    menuButton.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
    document.body.classList.remove("menu-open");
    menuButton.textContent = "Menu";
  };
  menuButton.addEventListener("click", () => {
    const opening = menuButton.getAttribute("aria-expanded") !== "true";
    menuButton.setAttribute("aria-expanded", String(opening));
    navigation.classList.toggle("is-open", opening);
    document.body.classList.toggle("menu-open", opening);
    menuButton.textContent = opening ? "Fermer" : "Menu";
  });
  navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
}
