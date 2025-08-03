import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import "./popup.css";
import stringSimilarity from "string-similarity";
import * as pdfjsLib from "pdfjs-dist/build/pdf";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.entry";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

function Popup() {
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState(""); // NEW STATE
  const [jobs, setJobs] = useState([]);
  const [resumeText, setResumeText] = useState("");

  const extractPDFText = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((s) => s.str).join(" ") + " ";
    }

    return text;
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const text =
      file.type === "application/pdf"
        ? await extractPDFText(file)
        : await file.text();

    setResumeText(text);
  };

  const [loading, setLoading] = useState(false);

  const fetchJobs = async () => {
    if (!location || !jobType) {
      alert("Please enter both job type and location.");
      return;
    }

    setLoading(true); // start loading

    try {
      const response = await fetch(
        `https://jsearch.p.rapidapi.com/search?query=${jobType} in ${location}&num_pages=1`,
        {
          method: "GET",
          headers: {
            "X-RapidAPI-Key":
              "42786a1620msh9bc1438879f5b74p1caef1jsn46e273e07e80",
            "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
          },
        }
      );

      const data = await response.json();
      setJobs(data.data.slice(0, 5));
    } catch (err) {
      console.error("Failed to fetch jobs", err);
    }

    setLoading(false); // stop loading
  };

  const matchScore = (resume, jobDescription) =>
    stringSimilarity.compareTwoStrings(resume, jobDescription);

  return (
    <div id="main-container">
      <div className="header">
        <h2 className="title">Nearby Jobs</h2>
      </div>

      <input
        type="text"
        value={jobType}
        placeholder="Job type (e.g. frontend, backend)"
        onChange={(e) => setJobType(e.target.value)}
      />

      <input
        type="text"
        value={location}
        placeholder="Enter your city"
        onChange={(e) => setLocation(e.target.value)}
      />

      <input type="file" accept=".pdf,.txt" onChange={handleResumeUpload} />

      <button onClick={fetchJobs}>Search</button>

      {loading ? (
        <div className="loader">
          <div className="spinner"></div>
        </div>
      ) : (
        jobs.map((job, idx) => {
          const score = resumeText
            ? matchScore(resumeText, job.job_description || "")
            : 0;
          return (
            <div key={idx} className="job-card">
              <strong>{job.job_title}</strong>
              <small>{job.employer_name}</small>
              <p className="match-score">
                Match Score: {(score * 100).toFixed(0)}%
              </p>
              <a href={job.job_apply_link} target="_blank" rel="noreferrer">
                Apply
              </a>
            </div>
          );
        })
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<Popup />);
