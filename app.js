/*
 * Object-oriented project browser
 * Project -> ProjectRepository -> ProjectFilter -> ProjectRenderer -> PortfolioApp
 */

class Project {
  constructor({ id, title, description, category, year, tags }) {
    if (!id || !title || !description || !category) {
      throw new Error("Project requires id, title, description, and category.");
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      throw new Error("Project year must be a valid four-digit year.");
    }
    if (!Array.isArray(tags) || tags.some(tag => typeof tag !== "string" || !tag.trim())) {
      throw new Error("Project tags must be a list of non-empty strings.");
    }
    this.id = id;
    this.title = title.trim();
    this.description = description.trim();
    this.category = category.trim();
    this.year = year;
    this.tags = tags.map(tag => tag.trim());
    Object.freeze(this.tags);
    Object.freeze(this);
  }

  matchesKeyword(keyword) {
    const query = keyword.trim().toLowerCase();
    if (!query) return true;
    const searchableText = [
      this.title, this.description, this.category, ...this.tags
    ].join(" ").toLowerCase();
    return searchableText.includes(query);
  }
}

class ProjectRepository {
  constructor(projects = []) {
    this.projects = [];
    projects.forEach(project => this.add(project));
  }

  add(project) {
    if (!(project instanceof Project)) {
      throw new TypeError("Only Project objects can be added.");
    }
    if (this.projects.some(item => item.id === project.id)) {
      throw new Error(`Duplicate project id: ${project.id}`);
    }
    this.projects.push(project);
  }

  getAll() {
    return [...this.projects];
  }

  getCategories() {
    return [...new Set(this.projects.map(project => project.category))].sort();
  }
}

class ProjectFilter {
  constructor(repository) {
    this.repository = repository;
    this.keyword = "";
    this.category = "all";
    this.sortOrder = "newest";
  }

  update({ keyword = this.keyword, category = this.category, sortOrder = this.sortOrder } = {}) {
    const validCategories = ["all", ...this.repository.getCategories()];
    const validSortOrders = ["newest", "oldest", "title"];
    if (!validCategories.includes(category)) throw new Error("Unknown category filter.");
    if (!validSortOrders.includes(sortOrder)) throw new Error("Unknown sort order.");
    if (typeof keyword !== "string") throw new TypeError("Keyword must be a string.");

    // Validate the complete request before changing state.
    this.keyword = keyword;
    this.category = category;
    this.sortOrder = sortOrder;
  }

  reset() {
    this.keyword = "";
    this.category = "all";
    this.sortOrder = "newest";
  }

  getResults() {
    const results = this.repository.getAll().filter(project => {
      const matchesCategory = this.category === "all" || project.category === this.category;
      return matchesCategory && project.matchesKeyword(this.keyword);
    });

    results.sort((a, b) => {
      if (this.sortOrder === "oldest") return a.year - b.year || a.title.localeCompare(b.title);
      if (this.sortOrder === "title") return a.title.localeCompare(b.title);
      return b.year - a.year || a.title.localeCompare(b.title);
    });
    return results;
  }
}

class ProjectRenderer {
  constructor({ listElement, countElement, statusElement, emptyElement }) {
    this.listElement = listElement;
    this.countElement = countElement;
    this.statusElement = statusElement;
    this.emptyElement = emptyElement;
  }

  render(projects, filterState) {
    this.listElement.replaceChildren();
    this.countElement.textContent = `${projects.length} PROJECT${projects.length === 1 ? "" : "S"}`;
    const isFiltered = Boolean(filterState.keyword) || filterState.category !== "all";
    this.statusElement.textContent = isFiltered ? "FILTERED RESULTS" : "SHOWING ALL ENTRIES";
    this.emptyElement.hidden = projects.length !== 0;

    projects.forEach(project => {
      const card = document.createElement("article");
      card.className = "project-card";

      const top = document.createElement("div");
      top.className = "card-top";
      const category = document.createElement("span");
      category.className = "category-pill";
      category.textContent = project.category.toUpperCase();
      const year = document.createElement("span");
      year.textContent = String(project.year);
      top.append(category, year);

      const content = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = project.title;
      const description = document.createElement("p");
      description.textContent = project.description;
      content.append(title, description);

      const tags = document.createElement("div");
      tags.className = "tags";
      project.tags.forEach(tagText => {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = tagText.toUpperCase();
        tags.append(tag);
      });

      const bottom = document.createElement("div");
      bottom.className = "card-bottom";
      bottom.append(tags);
      card.append(top, content, bottom);
      this.listElement.append(card);
    });
  }
}

class PortfolioApp {
  constructor(repository, filter, renderer) {
    this.repository = repository;
    this.filter = filter;
    this.renderer = renderer;
    this.searchInput = document.querySelector("#project-search");
    this.categorySelect = document.querySelector("#category-filter");
    this.sortSelect = document.querySelector("#sort-order");
    this.resetButton = document.querySelector("#reset-filters");
  }

  initialize() {
    this.populateCategories();
    this.bindEvents();
    this.refresh();
  }

  populateCategories() {
    this.repository.getCategories().forEach(categoryName => {
      const option = document.createElement("option");
      option.value = categoryName;
      option.textContent = categoryName.toUpperCase();
      this.categorySelect.append(option);
    });
  }

  bindEvents() {
    this.searchInput.addEventListener("input", () => this.applyControls());
    this.categorySelect.addEventListener("change", () => this.applyControls());
    this.sortSelect.addEventListener("change", () => this.applyControls());
    this.resetButton.addEventListener("click", () => this.reset());
  }

  applyControls() {
    this.filter.update({
      keyword: this.searchInput.value,
      category: this.categorySelect.value,
      sortOrder: this.sortSelect.value
    });
    this.refresh();
  }

  reset() {
    this.filter.reset();
    this.searchInput.value = "";
    this.categorySelect.value = "all";
    this.sortSelect.value = "newest";
    this.refresh();
  }

  refresh() {
    this.renderer.render(this.filter.getResults(), this.filter);
  }
}

const initialProjects = [
  new Project({
    id: "algorithm-analysis",
    title: "Algorithm Analysis",
    description: "Exploring sorting algorithms, time complexity, recursion, and dynamic programming through programming assignments.",
    category: "Academic",
    year: 2026,
    tags: ["Python", "Algorithms", "Problem Solving"]
  }),
  new Project({
    id: "personal-portfolio",
    title: "Personal Portfolio",
    description: "Designing and developing a personal portfolio website using HTML and CSS, hosted through GitHub Pages. This version adds an object-oriented project browser.",
    category: "Web Development",
    year: 2026,
    tags: ["HTML", "CSS", "JavaScript", "GitHub Pages", "OOP"]
  }),
  new Project({
    id: "discrete-mathematics",
    title: "Discrete Mathematics",
    description: "Studying mathematical structures, logical reasoning, graph theory, and their applications in computer science.",
    category: "Academic Study",
    year: 2026,
    tags: ["Mathematics", "Logic", "Theory"]
  }),
  new Project({
    id: "technology-research",
    title: "Technology Research",
    description: "Exploring developments in artificial intelligence, semiconductor technology, and the future of computing.",
    category: "Continuous Learning",
    year: 2026,
    tags: ["AI", "Technology", "Research"]
  })
];

const repository = new ProjectRepository(initialProjects);
const projectFilter = new ProjectFilter(repository);
const projectRenderer = new ProjectRenderer({
  listElement: document.querySelector("#project-list"),
  countElement: document.querySelector("#result-count"),
  statusElement: document.querySelector("#filter-status"),
  emptyElement: document.querySelector("#empty-state")
});
const portfolioApp = new PortfolioApp(repository, projectFilter, projectRenderer);
portfolioApp.initialize();
