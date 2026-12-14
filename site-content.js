// Public report entries only. Never add confidential workbooks or authenticated embed links.
// Each report: { title, tool: 'Tableau' | 'Power BI', question, approach, insight,
//   url, image: 'reports/example.webp', imageAlt, embedUrl (optional public embed) }
window.PORTFOLIO_REPORTS = [
  {
    title: 'Inside the Netflix catalog', tool: 'Tableau · Content analytics',
    question: 'How does the catalog vary by country, genre, content type, and year?',
    approach: 'A geographic view, genre and rating comparisons, and a timeline of titles added. Type and title filters connect the catalog overview with individual title details.',
    insight: 'Compare the movie and TV mix, then explore how genres, ratings, and geographic coverage differ within the published dataset.',
    url: 'https://public.tableau.com/app/profile/mukesh.seerapu/viz/Netflix_17121816818000/Netflix',
    image: 'reports/netflix.png', imageAlt: 'Mukesh’s Netflix Tableau dashboard showing country distribution, content ratings, genres, and titles added over time.'
  },
  {
    title: 'Stock performance in context', tool: 'Tableau · Financial analytics',
    question: 'How did a stock move over a selected period, and how does it compare with the S&P 500?',
    approach: 'Stock and date selectors bring together price trends, volume, daily returns, and a benchmark comparison. Ranked gainers and losers add market context.',
    insight: 'Explore price movement alongside trading volume and benchmark performance. This portfolio uses historical data published in April 2024, not a live market feed.',
    url: 'https://public.tableau.com/app/profile/mukesh.seerapu/viz/StockAnalysis-04_04_2024/StockAnalysis',
    image: 'reports/stock-analysis.png', imageAlt: 'Mukesh’s stock analysis Tableau dashboard with price measures, stock trend, S&P 500 comparison, trading volume, and daily returns.'
  }
];

window.PORTFOLIO_WORK = [
  {
    id: 'banking', url: 'projects/banking.html', category: 'engineering', number: '01', label: 'Banking · Data platform',
    title: 'One trusted view of banking data.',
    summary: 'Bringing core banking, lending, and member data together so reporting starts from a consistent foundation.',
    metric: '8+', metricLabel: 'source systems consolidated',
    stack: ['Snowflake', 'dbt', 'Azure', 'SQL'],
    question: 'How do you make reporting reliable when the same business data lives across disconnected systems?',
    approach: 'I built a metadata-driven ingestion framework, organized dbt transformations into staging, intermediate, and mart layers, and added automated tests and schema validation. Watermarks, run IDs, and reconciliation make failed runs recoverable.',
    result: 'A centralized warehouse with reusable source onboarding, tested transformations, and traceable data for downstream reporting.',
    evidence: 'Professional experience · Architecture summary; proprietary data and code are not published.'
  },
  {
    id: 'reporting', url: 'projects/reporting.html', category: 'analytics', number: '02', label: 'Analytics · Business intelligence',
    title: 'From recurring reports to usable answers.',
    summary: 'Power BI and Qlik Sense reporting that helps business teams work from shared data and spend less time preparing reports.',
    metric: '40+', metricLabel: 'business users supported',
    stack: ['Power BI', 'DAX', 'Qlik Sense', 'Data modeling'],
    question: 'How can business users get consistent reporting without repeating the same manual preparation?',
    approach: 'I delivered Power BI and Qlik Sense dashboards on top of the enterprise data platform, connecting warehouse data to the reporting needs of business users.',
    result: 'Supported 40+ business users and reduced report generation time by 60%, as documented in my professional experience.',
    evidence: 'Professional experience · Report data is proprietary; this is a delivery summary, not a public dashboard.'
  },
  {
    id: 'annuities', url: 'projects/annuities.html', category: 'engineering', number: '03', label: 'Financial services · AWS',
    title: 'Reliable data for financial reporting.',
    summary: 'An AWS data platform for annuity policy, premium, withdrawal, and valuation data, with reconciliation built into the workflow.',
    metric: '30+', metricLabel: 'daily batch jobs orchestrated',
    stack: ['AWS', 'Airflow', 'Redshift', 'Spark'],
    question: 'How do you move financial data processing to the cloud while keeping reporting auditable?',
    approach: 'I orchestrated batch pipelines with Airflow across S3, Redshift, DynamoDB, and RDS; ran Spark transformations on EMR; and moved streaming ingestion from Kafka to Kinesis. Reusable views and stored procedures supported actuarial, finance, and investment reporting.',
    result: 'Dependency-aware orchestration for 30+ daily jobs and financial reconciliation that traces differences back to the affected policy or batch.',
    evidence: 'Professional experience · Generalized architecture; no client datasets or source code are shared.'
  },
  {
    id: 'lakehouse', url: 'projects/lakehouse.html', category: 'engineering', number: '04', label: 'Architecture study · Azure Databricks',
    title: 'Designing a lakehouse for consistent analytics.',
    summary: 'A layered data foundation that turns raw operational records into conformed datasets for BI and data science.',
    metric: '3', metricLabel: 'layers: Bronze, Silver, Gold',
    stack: ['Databricks', 'Delta Lake', 'PySpark', 'ADF'],
    question: 'How do you replace duplicated ETL jobs with a data foundation that teams can reuse?',
    approach: 'This reference design uses ADLS Gen2 and Delta Lake, ADF orchestration, Databricks transformations, CDC, SCD Type 2 and quality gates.',
    result: 'Intended outcome: reusable ingestion, replayable pipelines and validated data before publication. The design has not been execution-tested.',
    evidence: 'Illustrative reference architecture · Not claimed as completed employer work.'
  }
];

window.PORTFOLIO_WORK.push(...[
  {
    "id": "hotel",
    "category": "engineering",
    "label": "Hospitality · Distributed data",
    "title": "Hotel booking and pricing analytics",
    "summary": "Explore data processing for booking events, customer behavior and pricing datasets.",
    "stack": [
      "Spark SQL",
      "PySpark",
      "Kafka",
      "Azure"
    ],
    "question": "How can booking and behavioral data support reliable operational and analytical workloads?",
    "approach": "Build repeatable ingestion and distributed transformation workflows for booking, pricing and clickstream data, with quality checks.",
    "result": "Supports consistent analytical datasets for downstream consumers.",
    "evidence": "Professional experience · High-level OYO work summary; no proprietary datasets or measured results are published."
  },
  {
    "id": "regulatory",
    "category": "engineering",
    "label": "Banking · Azure integration",
    "title": "Financial and regulatory data preparation",
    "summary": "Enterprise ingestion and reporting data at FHLB Des Moines.",
    "stack": [
      "Azure",
      "SQL",
      "ETL"
    ],
    "question": "How can financial reporting use consistently prepared source data?",
    "approach": "Support source integration, SQL transformations, data preparation and reporting validation.",
    "result": "Organized data for enterprise analytical use.",
    "evidence": "Professional experience · High-level summary."
  },
  {
    "id": "retail",
    "category": "engineering",
    "label": "Entrepreneurship · Product engineering",
    "title": "Zmed — Retail inventory and order management",
    "summary": "Co-founded Jhink and led engineering for a B2B retail SaaS product.",
    "stack": [
      "Python",
      "Django",
      "MySQL",
      "REST APIs"
    ],
    "question": "How can retailers organize inventory and order workflows through a software product?",
    "approach": "Design application interfaces, APIs and operational data structures; coordinate product engineering and delivery.",
    "result": "Product development spanning application, data and engineering leadership.",
    "evidence": "Professional experience · Co-founder and engineering lead; no unverified commercial outcomes are claimed."
  }
]);
