const progression = {
  "6e": {
    stage: "FIRST STEPS", age: "Observe & discover",
    title: "We learn to ask the right questions.",
    description: "Pupils identify the components of a system, follow precise instructions and discover how to turn an idea into a sequence of instructions.",
    project: "Create an interactive animation and explain how it works.",
    skills: ["Digital vocabulary in English", "Logic and precision", "First algorithms"]
  },
  "5e": {
    stage: "UNDERSTAND & CREATE", age: "Code with a plan",
    title: "We turn an idea into action.",
    description: "Pupils build programmes using variables, repetition and conditions. They learn to test their choices and fix what does not work.",
    project: "Code a quiz or animation that responds to user input.",
    skills: ["Variables and conditions", "Loops and testing", "Guided debugging"]
  },
  "4e": {
    stage: "ANALYSE & ORGANISE", age: "Connect ideas to systems",
    title: "We find out what happens behind the scenes.",
    description: "Activities explore data, networks and computer components. Pupils describe a need, choose a solution and explain their decisions.",
    project: "Explore a network and map how data travels.",
    skills: ["Data and representation", "Networks and communication", "Evaluating solutions"]
  },
  "3e": {
    stage: "DESIGN & EXPLAIN", age: "Become more independent",
    title: "We design, check and explain our choices.",
    description: "Pupils take on more open-ended projects: break down a problem, plan an algorithm, code, test different ideas and present a result.",
    project: "Design a programme or website to meet a defined need.",
    skills: ["Algorithms and programming", "Testing and improvement", "Presenting in English"]
  },
  "2nde": {
    stage: "DEEPEN & APPLY", age: "Build a foundation for IGCSE",
    title: "We connect knowledge with real-world uses.",
    description: "Pupils apply what they know to more complex situations involving systems, software, networks, data, digital tools and text-based programming.",
    project: "Create a digital product and document how it was designed and tested.",
    skills: ["Computer systems concepts", "Practical ICT skills", "Reasoning and communication"]
  }
};

const tabs = [...document.querySelectorAll(".year-tab")];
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
    menuButton.textContent = opening ? "Close" : "Menu";
  });
  navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
}
