const API_BASE = (window.location.port === '5500' || window.location.protocol === 'file:')
  ? 'http://localhost:3000'
  : '';

if (window.location.port === '5500') {
  const target = 'http://localhost:3000' + window.location.pathname + window.location.search + window.location.hash;
  window.location.replace(target);
}

function apiUrl(path) {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return API_BASE + path;
}

function getAuthUser() {
  const raw = localStorage.getItem('authUser');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getLoggedInUsername() {
  const user = getAuthUser();
  return user ? (user.name || user.email) : null;
}

function logout() {
  localStorage.removeItem('authUser');
  window.location.href = 'login.html';
}

function checkLogin(redirect = true) {
  if (!getAuthUser() && redirect) {
    alert('Please login first.');
    window.location.href = 'login.html';
  }
}

async function apiRequest(url, options = {}) {
  const res = await fetch(apiUrl(url), {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || ('HTTP ' + res.status));
  }
  return data;
}

async function apiRequestForm(url, formData, options = {}) {
  const res = await fetch(apiUrl(url), {
    method: options.method || 'POST',
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || ('HTTP ' + res.status));
  }
  return data;
}

document.getElementById('loginForm')?.addEventListener('submit', async function (e) {
  e.preventDefault();
  const email = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  try {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem('authUser', JSON.stringify({ ...data.user, token: data.token }));
    alert('Login successful!');
    window.location.href = 'index.html';
  } catch (err) {
    alert('Login failed: ' + err.message);
  }
});

document.getElementById('signupForm')?.addEventListener('submit', async function (e) {
  e.preventDefault();
  const name = document.getElementById('signupUsername').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value.trim();

  if (!name || !email || !password) {
    alert('Please fill all fields.');
    return;
  }

  try {
    await apiRequest('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
    alert('Signup successful! Please login.');
    window.location.href = 'login.html?email=' + encodeURIComponent(email);
  } catch (err) {
    if ((err.message || '').toLowerCase().includes('email exists')) {
      alert('This email is already registered. Please login.');
      window.location.href = 'login.html?email=' + encodeURIComponent(email);
      return;
    }
    alert('Signup failed: ' + err.message);
  }
});

function prefillLoginEmailFromQuery() {
  const loginInput = document.getElementById('loginUsername');
  if (!loginInput) return;
  const url = new URL(window.location.href);
  const email = url.searchParams.get('email');
  if (email) loginInput.value = email;
}

function updateAuthLinks() {
  const user = getAuthUser();
  const loginLink = document.getElementById('login-link');
  const signupLink = document.getElementById('signup-link');
  const logoutLink = document.getElementById('logout-link');
  if (loginLink) loginLink.style.display = user ? 'none' : 'inline';
  if (signupLink) signupLink.style.display = user ? 'none' : 'inline';
  if (logoutLink) logoutLink.style.display = user ? 'inline' : 'none';
  if (logoutLink) logoutLink.onclick = logout;
}

async function getJobsArray() {
  return apiRequest('/api/jobs');
}

function renderJobCards(jobs) {
  return jobs.map((job) => `
    <div class="job-card">
      <h3>${job.title}</h3>
      <p><strong>${job.company || ''}</strong> - ${job.location || ''}</p>
      <p>${(job.description || '').substring(0, 140)}${(job.description || '').length > 140 ? '...' : ''}</p>
      <a href="job-detail.html?id=${job.id}">View Details</a>
    </div>
  `).join('');
}

async function loadFeaturedJobs() {
  const container = document.getElementById('featured-jobs');
  if (!container) return;
  container.innerHTML = '<p>Loading jobs...</p>';
  try {
    const jobs = await getJobsArray();
    container.innerHTML = jobs.length ? renderJobCards(jobs.slice(0, 3)) : '<p>No jobs available.</p>';
  } catch (err) {
    container.innerHTML = '<p>Failed to load jobs.</p>';
  }
}

async function loadJobsList() {
  const jobsListDiv = document.getElementById('jobsList');
  if (!jobsListDiv) return;

  let jobs = [];
  jobsListDiv.innerHTML = '<p>Loading jobs...</p>';
  try {
    jobs = await getJobsArray();
  } catch (err) {
    jobsListDiv.innerHTML = '<p>Failed to load jobs.</p>';
    return;
  }

  function showJobs(filter = '') {
    const key = filter.toLowerCase();
    const filtered = jobs.filter((job) =>
      (job.title || '').toLowerCase().includes(key) ||
      (job.company || '').toLowerCase().includes(key) ||
      (job.location || '').toLowerCase().includes(key)
    );
    jobsListDiv.innerHTML = filtered.length ? renderJobCards(filtered) : '<p>No jobs found.</p>';
  }

  showJobs('');
  document.getElementById('jobSearch')?.addEventListener('input', (e) => showJobs(e.target.value));
}

function getQueryParam(name) {
  const url = new URL(window.location.href);
  return url.searchParams.get(name);
}

async function loadJobDetailPage() {
  const box = document.getElementById('job-detail-box');
  if (!box) return;
  const jobId = Number(getQueryParam('id'));
  if (!jobId) {
    box.innerHTML = '<p>Job not found!</p>';
    return;
  }

  try {
    const job = await apiRequest('/api/jobs/' + jobId);
    box.innerHTML = `
      <h2>${job.title}</h2>
      <p><strong>${job.company || ''}</strong> - ${job.location || ''}</p>
      <p>${job.description || ''}</p>
      <button class="btn" id="applyBtn">Apply Now</button>
      <div id="applyFormBox"></div>
    `;

    document.getElementById('applyBtn').onclick = function () {
      const user = getAuthUser();
      box.innerHTML += `
        <div id="applicationBox">
          <h3>Apply for ${job.title}</h3>
          <form id="jobApplyForm">
            <div class="input-box">
              <input type="text" id="applicantName" required placeholder=" " value="${(user?.name || '').replace(/"/g, '&quot;')}" />
              <label for="applicantName">Your Name</label>
            </div>
            <div class="input-box">
              <input type="email" id="applicantEmail" required placeholder=" " value="${(user?.email || '').replace(/"/g, '&quot;')}" />
              <label for="applicantEmail">Your Email</label>
            </div>
            <div class="input-box">
              <input type="file" id="resumeFile" required accept=".pdf,.doc,.docx" />
              <label for="resumeFile">Upload Resume (PDF/DOC/DOCX)</label>
            </div>
            <button type="submit">Submit Application</button>
          </form>
        </div>
      `;

      document.getElementById('jobApplyForm').onsubmit = async function (e) {
        e.preventDefault();
        const authUser = getAuthUser();
        if (!authUser) {
          alert('You must be logged in to apply.');
          window.location.href = 'login.html';
          return;
        }

        const resumeFile = document.getElementById('resumeFile').files[0];
        if (!resumeFile) {
          alert('Please upload your resume file.');
          return;
        }
        const coverText = 'Applicant: ' + document.getElementById('applicantName').value.trim();

        try {
          const formData = new FormData();
          formData.append('userId', String(authUser.id));
          formData.append('userEmail', authUser.email || '');
          formData.append('coverText', coverText);
          formData.append('resume', resumeFile);

          await apiRequestForm('/api/jobs/' + job.id + '/apply', formData, { method: 'POST' });
          alert('Application submitted and saved to database!');
          window.location.href = 'candidate-dashboard.html';
        } catch (err) {
          alert('Application failed: ' + err.message);
        }
      };
    };
  } catch (err) {
    box.innerHTML = '<p>Job not found!</p>';
  }
}

async function loadCandidateDashboard() {
  checkLogin();
  const user = getAuthUser();
  const profile = document.getElementById('candidate-username');
  if (profile) profile.innerText = 'User: ' + (user.name || user.email);

  const list = document.getElementById('application-list');
  if (list) {
    list.innerHTML = '<li>Loading applications...</li>';
    try {
      const apps = await apiRequest('/api/jobs/applications?userId=' + encodeURIComponent(user.id));
      if (!apps.length) {
        list.innerHTML = '<li>No job applications yet.</li>';
      } else {
        list.innerHTML = apps.map((app) =>
          `<li><strong>${app.job_title}</strong> @${app.company || '-'} on ${new Date(app.created_at).toLocaleDateString()} - <a href="${apiUrl(app.resume_url)}" target="_blank" rel="noopener">View Resume</a></li>`
        ).join('');
      }
    } catch (err) {
      list.innerHTML = '<li>Failed to load applications.</li>';
    }
  }

  if (document.getElementById('latest-jobs')) loadLatestJobsOnDashboard();
}

async function loadLatestJobsOnDashboard() {
  const container = document.getElementById('latest-jobs');
  if (!container) return;
  container.innerText = 'Loading jobs...';
  try {
    const jobs = await getJobsArray();
    if (!jobs.length) {
      container.innerHTML = '<p>No jobs available.</p>';
      return;
    }
    container.innerHTML = renderJobCards(jobs.slice(0, 6));
  } catch (err) {
    container.innerHTML = '<p>Failed to load jobs. Try refreshing.</p>';
  }
}

document.getElementById('postJobForm')?.addEventListener('submit', async function (e) {
  e.preventDefault();
  checkLogin();
  const title = document.getElementById('jobTitle').value.trim();
  const company = document.getElementById('companyName').value.trim();
  const location = document.getElementById('jobLocation').value.trim();
  const brief = document.getElementById('jobBrief').value.trim();

  try {
    await apiRequest('/api/jobs', {
      method: 'POST',
      body: JSON.stringify({
        title,
        company,
        location,
        description: brief
      })
    });
    alert('Job posted and stored in database!');
    this.reset();
    loadPostedJobs();
  } catch (err) {
    alert('Failed to post job: ' + err.message);
  }
});

async function loadPostedJobs() {
  const list = document.getElementById('posted-job-list');
  if (!list) return;
  list.innerHTML = '<li>Loading jobs...</li>';
  try {
    const jobs = await getJobsArray();
    if (!jobs.length) {
      list.innerHTML = '<li>No jobs posted yet.</li>';
      return;
    }
    list.innerHTML = jobs.map((j) =>
      `<li><strong>${j.title}</strong> @${j.company || '-'} [${j.location || '-'}]</li>`
    ).join('');
  } catch (err) {
    list.innerHTML = '<li>Failed to load jobs.</li>';
  }
}

document.addEventListener('DOMContentLoaded', function () {
  prefillLoginEmailFromQuery();
  updateAuthLinks();
  if (document.getElementById('featured-jobs')) loadFeaturedJobs();
  if (document.getElementById('jobsList')) loadJobsList();
  if (document.getElementById('application-list')) loadCandidateDashboard();
  if (document.getElementById('posted-job-list')) {
    checkLogin();
    loadPostedJobs();
  }
  if (document.getElementById('job-detail-box')) loadJobDetailPage();
});
