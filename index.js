const http = require('http');
const fs = require('fs');
const path = require('path');

// ---------- توابع کمکی (Helper Functions) ----------
function readData(fileName) {
    const filePath = path.join(__dirname, 'data', fileName);
    try {
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

function writeData(fileName, data) {
    const filePath = path.join(__dirname, 'data', fileName);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// ---------- ایجاد سرور ----------
const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;
    const method = req.method;

    res.setHeader('Content-Type', 'application/json');

  
    // ---------- ثبت دانشجو (POST /students) ----------
if (pathname === '/students' && method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
        try {
            const { firstName, lastName, age } = JSON.parse(body);

            // اعتبارسنجی اولیه
            if (!firstName || typeof firstName !== 'string' ||
                !lastName || typeof lastName !== 'string' ||
                !age || typeof age !== 'number') {
                res.statusCode = 400;
                return res.end(JSON.stringify({
                    error: 'firstName (رشته)، lastName (رشته) و age (عدد) الزامی هستند.'
                }));
            }

            // ---------- بررسی دانشجوی تکراری  ----------
            const students = readData('students.json');
            const duplicateStudent = students.some(s =>
                s.firstName === firstName &&
                s.lastName === lastName &&
                s.age === age
            );

            if (duplicateStudent) {
                res.statusCode = 400;
                return res.end(JSON.stringify({
                    error: 'این دانشجو قبلاً ثبت شده است.'
                }));
            }

            // ثبت دانشجو
            const newId = students.length > 0 ? students[students.length - 1].id + 1 : 1;
            const newStudent = { id: newId, firstName, lastName, age };
            students.push(newStudent);
            writeData('students.json', students);

            res.statusCode = 201;
            res.end(JSON.stringify(newStudent));
        } catch (error) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'JSON نامعتبر' }));
        }
    });
    return;
}

    // ----------- 2. دریافت همه دانشجوها (GET /students) -------------
    if (pathname === '/students' && method === 'GET' && !url.searchParams.has('id')) {
        const students = readData('students.json');
        res.end(JSON.stringify(students));
        return;
    }

    // --------- 3. دریافت یک دانشجو با شناسه (GET /students?id=1) -----------
    if (pathname === '/students' && method === 'GET' && url.searchParams.has('id')) {
        const id = parseInt(url.searchParams.get('id'));
        const students = readData('students.json');
        const student = students.find(s => s.id === id);
        if (!student) {
            res.statusCode = 404;
            return res.end(JSON.stringify({ error: 'دانشجو پیدا نشد.' }));
        }
        res.end(JSON.stringify(student));
        return;
    }

   
    // ---------- 4. ثبت درس (POST /courses) ----------
if (pathname === '/courses' && method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
        try {
            const { title, capacity } = JSON.parse(body);

            // ---------- اعتبارسنجی اولیه ----------
            if (!title || typeof title !== 'string' || !capacity || typeof capacity !== 'number') {
                res.statusCode = 400;
                return res.end(JSON.stringify({
                    error: 'title (رشته) و capacity (عدد) الزامی هستند.'
                }));
            }

            // ---------- بررسی درس تکراری (بر اساس title و capacity) ----------
            const courses = readData('courses.json');
            const duplicateCourse = courses.some(c =>
                c.title === title && c.capacity === capacity
            );

            if (duplicateCourse) {
                res.statusCode = 400;
                return res.end(JSON.stringify({
                    error: 'این درس قبلاً ثبت شده است.'
                }));
            }

            // ---------- ثبت درس ----------
            const newId = courses.length > 0 ? courses[courses.length - 1].id + 1 : 101;
            const newCourse = { id: newId, title, capacity };
            courses.push(newCourse);
            writeData('courses.json', courses);

            res.statusCode = 201;
            res.end(JSON.stringify(newCourse));
        } catch (error) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'JSON نامعتبر' }));
        }
    });
    return;
}

    // ----------- 5. دریافت همه درس‌ها (GET /courses) ----------
    if (pathname === '/courses' && method === 'GET') {
        const courses = readData('courses.json');
        res.end(JSON.stringify(courses));
        return;
    }

    // ------------- 6. انتخاب واحد (POST /enroll) -------------
    if (pathname === '/enroll' && method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const { studentId, courseId } = JSON.parse(body);
                if (!studentId || !courseId) {
                    res.statusCode = 400;
                    return res.end(JSON.stringify({
                        error: 'studentId و courseId الزامی هستند.'
                    }));
                }

                // بررسی وجود دانشجو
                const students = readData('students.json');
                const studentExists = students.some(s => s.id === studentId);
                if (!studentExists) {
                    res.statusCode = 404;
                    return res.end(JSON.stringify({ error: 'دانشجو وجود ندارد.' }));
                }

                // بررسی وجود درس
                const courses = readData('courses.json');
                const courseExists = courses.some(c => c.id === courseId);
                if (!courseExists) {
                    res.statusCode = 404;
                    return res.end(JSON.stringify({ error: 'درس وجود ندارد.' }));
                }

                // بررسی ظرفیت درس
                const enrollments = readData('enrollments.json');
                const courseEnrollments = enrollments.filter(e => e.courseId === courseId);
                const course = courses.find(c => c.id === courseId);
                if (courseEnrollments.length >= course.capacity) {
                    res.statusCode = 400;
                    return res.end(JSON.stringify({ error: 'ظرفیت درس پر است.' }));
                }

                // بررسی ثبت تکراری
                const alreadyEnrolled = enrollments.some(
                    e => e.studentId === studentId && e.courseId === courseId
                );
                if (alreadyEnrolled) {
                    res.statusCode = 400;
                    return res.end(JSON.stringify({
                        error: 'این دانشجو قبلاً در این درس ثبت‌نام کرده است.'
                    }));
                }

                // ثبت‌نام جدید
                const newEnrollment = { studentId, courseId };
                enrollments.push(newEnrollment);
                writeData('enrollments.json', enrollments);

                res.statusCode = 201;
                res.end(JSON.stringify(newEnrollment));
            } catch (error) {
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'JSON نامعتبر' }));
            }
        });
        return;
    }

    // ------------ 7. مشاهده درس‌های یک دانشجو (GET /student-courses?id=1) -------------
    if (pathname === '/student-courses' && method === 'GET' && url.searchParams.has('id')) {
        const studentId = parseInt(url.searchParams.get('id'));
        const enrollments = readData('enrollments.json');
        const courses = readData('courses.json');

        const enrolledCourseIds = enrollments
            .filter(e => e.studentId === studentId)
            .map(e => e.courseId);
        const studentCourses = courses.filter(c => enrolledCourseIds.includes(c.id));

        res.end(JSON.stringify(studentCourses));
        return;
    }

    // ---------- 8. مشاهده دانشجوهای یک درس (GET /course-students?id=101)-------------
    if (pathname === '/course-students' && method === 'GET' && url.searchParams.has('id')) {
        const courseId = parseInt(url.searchParams.get('id'));
        const enrollments = readData('enrollments.json');
        const students = readData('students.json');

        const enrolledStudentIds = enrollments
            .filter(e => e.courseId === courseId)
            .map(e => e.studentId);
        const courseStudents = students.filter(s => enrolledStudentIds.includes(s.id));

        res.end(JSON.stringify(courseStudents));
        return;
    }

    // ---------------  اگر مسیر پیدا نشد -------------
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'مسیر مورد نظر وجود ندارد.' }));
});

// ---------- راه‌اندازی سرور ----------
const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});