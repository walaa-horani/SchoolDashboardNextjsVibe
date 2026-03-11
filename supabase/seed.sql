-- ============================================================
-- Dummy Data Seed Script (Admin, Teachers, Students, Grades)
-- Password for all users: 'pass123'
-- ============================================================

-- Ensure pgcrypto is enabled for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ 
DECLARE
  admin_id UUID := gen_random_uuid();
  teacher1_id UUID := gen_random_uuid();
  teacher2_id UUID := gen_random_uuid();
  
  student1_id UUID := gen_random_uuid();
  student2_id UUID := gen_random_uuid();
  student3_id UUID := gen_random_uuid();
  student4_id UUID := gen_random_uuid();

  class1_id UUID := gen_random_uuid();
  class2_id UUID := gen_random_uuid();

  lesson1_id UUID := gen_random_uuid();
  lesson2_id UUID := gen_random_uuid();

  student_rec_1 UUID;
  student_rec_2 UUID;
  student_rec_3 UUID;
  student_rec_4 UUID;
BEGIN

  -- 1. Create Auth Users (this will trigger handle_new_user and create profiles)
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES 
    (admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@school.com', crypt('pass123', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Admin Boss","role":"admin"}', NOW(), NOW()),
    
    (teacher1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teacher1@school.com', crypt('pass123', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Alice Teacher","role":"teacher"}', NOW(), NOW()),
    (teacher2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teacher2@school.com', crypt('pass123', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Bob Master","role":"teacher"}', NOW(), NOW()),
    
    (student1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student1@school.com', crypt('pass123', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Charlie Student","role":"student"}', NOW(), NOW()),
    (student2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student2@school.com', crypt('pass123', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Diana Learner","role":"student"}', NOW(), NOW()),
    (student3_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student3@school.com', crypt('pass123', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Evan Pupil","role":"student"}', NOW(), NOW()),
    (student4_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student4@school.com', crypt('pass123', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Fiona Scholar","role":"student"}', NOW(), NOW());

  -- Pause for a tiny fraction just to ensure triggers finish inserting the profiles.
  PERFORM pg_sleep(0.5);

  -- Admin is already promoted by trigger meta_data but let's ensure roles are correct
  UPDATE public.profiles SET role = 'admin' WHERE id = admin_id;
  UPDATE public.profiles SET role = 'teacher' WHERE id = teacher1_id OR id = teacher2_id;
  
  -- 2. Create Classrooms
  INSERT INTO public.classrooms (id, name, teacher_id) VALUES
    (class1_id, 'Math 101', teacher1_id),
    (class2_id, 'History 201', teacher2_id);

  -- 3. Create Students (Assign to Classrooms)
  INSERT INTO public.students (profile_id, classroom_id) VALUES
    (student1_id, class1_id) RETURNING id INTO student_rec_1;
  INSERT INTO public.students (profile_id, classroom_id) VALUES
    (student2_id, class1_id) RETURNING id INTO student_rec_2;
  INSERT INTO public.students (profile_id, classroom_id) VALUES
    (student3_id, class2_id) RETURNING id INTO student_rec_3;
  INSERT INTO public.students (profile_id, classroom_id) VALUES
    (student4_id, class2_id) RETURNING id INTO student_rec_4;

  -- 4. Create Lessons
  INSERT INTO public.lessons (id, title, description, classroom_id, scheduled_at) VALUES
    (lesson1_id, 'Algebra Basics', 'Introduction to variables', class1_id, NOW() + INTERVAL '1 day'),
    (lesson2_id, 'World War I', 'Causes and alliances', class2_id, NOW() + INTERVAL '2 days');

  -- 5. Add Grades
  INSERT INTO public.grades (student_id, lesson_id, score) VALUES
    (student_rec_1, lesson1_id, 85.50),
    (student_rec_2, lesson1_id, 92.00),
    (student_rec_3, lesson2_id, 78.00),
    (student_rec_4, lesson2_id, 88.50);

END $$;
