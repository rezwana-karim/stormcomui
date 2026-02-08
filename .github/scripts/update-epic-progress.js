// update-epic-progress.js
// Script to update Epic issue progress for GitHub Actions workflow
// Extracted from previous YAML-embedded logic

const { Octokit } = require("@octokit/rest");

async function run() {
  try {
    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new Error("GITHUB_TOKEN not set");
    const octokit = new Octokit({ auth: token });
    const repo = process.env.GITHUB_REPOSITORY;
    if (!repo) throw new Error("GITHUB_REPOSITORY not set");
    const [owner, repoName] = repo.split("/");
    const epicNumber = parseInt(process.env.EPIC_ISSUE_NUMBER || "0", 10);
    
    // Skip if not a valid issue number (when triggered on non-sub-issue events)
    if (epicNumber <= 0) {
      console.log("No valid epic issue number provided. Skipping progress update.");
      return;
    }

    // Fetch the epic issue
    const { data: epic } = await octokit.issues.get({
      owner,
      repo: repoName,
      issue_number: epicNumber,
    });

    if (!epic) {
      console.log(`Epic issue #${epicNumber} not found`);
      return;
    }

    // Find all sub-issues referenced in the epic body (e.g., #123)
    const epicBodyText = epic.body || "";
    const subIssueNumbers = Array.from(
      epicBodyText.matchAll(/#(\d+)/g),
      (m) => parseInt(m[1], 10)
    ).filter((n) => n !== epicNumber); // Filter out the epic number itself

    if (subIssueNumbers.length === 0) {
      console.log(`Epic #${epicNumber} has no sub-issue references`);
      return;
    }

    // Fetch sub-issue states with error handling
    const subIssueResults = await Promise.allSettled(
      subIssueNumbers.map(async (number) => {
        const { data } = await octokit.issues.get({
          owner,
          repo: repoName,
          issue_number: number,
        });
        return { number, title: data.title, state: data.state };
      })
    );

    // Process results and separate successes from failures
    const subIssues = [];
    const failedIssues = [];

    subIssueResults.forEach((result, index) => {
      if (result.status === "fulfilled") {
        subIssues.push(result.value);
      } else {
        failedIssues.push({
          number: subIssueNumbers[index],
          reason: result.reason?.message || "Unknown error",
        });
      }
    });

    if (failedIssues.length > 0) {
      console.warn(
        `Failed to fetch ${failedIssues.length} sub-issue(s):`,
        failedIssues.map((f) => `#${f.number} (${f.reason})`).join(", ")
      );
    }

    if (subIssues.length === 0) {
      console.log("No accessible sub-issues found");
      return;
    }

    const total = subIssues.length;
    const completed = subIssues.filter((i) => i.state === "closed").length;
    const inProgress = subIssues.filter((i) => i.state === "open").length;
    const notStarted = 0; // Optionally, add logic for "not started" if needed
    const percentage = total ? Math.round((completed / total) * 100) : 0;

    const progressSection = `## Progress Tracking\n- **Total Sub-Issues**: ${total}\n- **Completed**: ${completed} (${percentage}%)\n- **In Progress**: ${inProgress}\n- **Not Started**: ${notStarted}\n\n${subIssues
      .map(
        (i) => `- ${i.state === "closed" ? "✅" : "⏳"} #${i.number} - ${i.title}`
      )
      .join("\n")}`;

    // Update epic issue body
    const progressRegex = /## Progress Tracking[\s\S]*?(?=##|$)/;
    let newBody = epic.body || "";
    if (progressRegex.test(newBody)) {
      newBody = newBody.replace(progressRegex, progressSection + "\n\n");
    } else {
      newBody = newBody + "\n\n" + progressSection;
    }

    await octokit.issues.update({
      owner,
      repo: repoName,
      issue_number: epicNumber,
      body: newBody,
    });

    console.log("Epic progress updated successfully");
  } catch (error) {
    console.error("Error updating epic progress:", error.message);
    if (error.response) {
      console.error("API Response Status:", error.response.status);
      console.error("API Response:", error.response.data);
    }
    process.exit(1);
  }
}

run();
