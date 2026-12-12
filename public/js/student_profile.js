const profileButton = document.getElementById('profile-button');
const profileDropdown = document.getElementById('profile-dropdown');
const viewMyProfile = document.getElementById('view-user-profile');
const classmateList = document.querySelector('.student-cards');
const profileBackButton = document.getElementById('back-to-classmates');
const profileMessage = document.getElementById('student-profile-message');

let signedInStudent = null;
let profileReturnPage = 'home';

// Call this with the student's details after login succeeds.
function setSignedInStudent(student) {
    signedInStudent = student;

    document.getElementById('profile-username').textContent = student.name;
    document.getElementById('user-picture').src =
        student.photo || 'images/default_pic.png';

    document.getElementById('logged-in-user').hidden = false;
}

// Fill the same profile section for any student.
function showStudentProfile(student) {
    document.getElementById('stu-profile-pic').src =
        student.photo || 'images/default_pic.png';
    document.getElementById('stu-profile-name').textContent = student.name;
    document.getElementById('stu-profile-programme').textContent = student.programme;
    document.getElementById('stu-profile-year-campus').textContent = student.yearCampus;
    document.getElementById('student-bio').textContent = student.bio;

    const status = document.getElementById('stu-profile-status');
    status.textContent = student.status || '';
    status.hidden = !status.textContent;

    const interests = document.getElementById('student-interests');
    interests.textContent = '';

    for (const interest of student.interests) {
        const tag = document.createElement('span');
        tag.textContent = interest;
        interests.appendChild(tag);
    }

    switch_page('student-profile');
}

// Open or close the account dropdown.
profileButton.addEventListener('click', function () {
    profileDropdown.hidden = !profileDropdown.hidden;
});

// Show the signed-in student's profile.
viewMyProfile.addEventListener('click', function () {
    if (!signedInStudent) return;

    const currentPage = document.querySelector('#home-view .page:not([hidden])');

    if (currentPage && currentPage.id !== 'student-profile') {
        profileReturnPage = currentPage.id;
    }

    profileDropdown.hidden = true;
    profileBackButton.textContent = '← Back';
    profileMessage.hidden = true;

    showStudentProfile(signedInStudent);
});

// Read the details from whichever classmate card was clicked.
classmateList.addEventListener('click', function (event) {
    const button = event.target.closest('.view-student-profile');
    if (!button) return;

    const card = button.closest('.student-card');
    const info = card.querySelector('.student-info');
    const details = info.querySelectorAll('p');
    const interests = [];

    for (const tag of card.querySelectorAll('.hobbies span')) {
        interests.push(tag.textContent.trim());
    }

    profileReturnPage = 'program';
    profileBackButton.textContent = '← Back to classmates';
    profileMessage.hidden = false;

    profileMessage.onclick = function () {
        card.querySelector('.message-button')?.click();
    };

    showStudentProfile({
        name: info.querySelector('h3').textContent.trim(),
        photo: info.querySelector('img').src,
        programme: details[0].textContent.trim(),
        yearCampus: details[1].textContent.trim(),
        bio: card.querySelector('.stu-bio').textContent.trim(),
        status: info.querySelector('.stu-status')?.textContent.trim(),
        interests: interests
    });
});

profileBackButton.addEventListener('click', function () {
    switch_page(profileReturnPage);
});

setSignedInStudent({
    name: 'Emaan Fatima',
    programme: 'BSc in AI and Data Science',
    yearCampus: 'Year 2 · Dubai',
    bio: 'I enjoy learning new things and building projects.',
    interests: ['Robotics', 'Machine Vision', 'Physical AI']
});