(() => {
  const dictionary = {
    'A simpler way to be seen': 'देखभाल का आसान तरीका',
    'Care begins before the appointment.': 'देखभाल अपॉइंटमेंट से पहले शुरू होती है।',
    'Book a visit, share what’s on your mind, and let your care team prepare before you arrive.': 'अपॉइंटमेंट बुक करें, अपनी परेशानी बताएं और आने से पहले अपनी देखभाल टीम को तैयारी करने दें।',
    'Your care team is ready when you are': 'आपकी देखभाल टीम आपकी सहायता के लिए तैयार है',
    'Welcome to CarePath': 'CarePath में आपका स्वागत है',
    'Sign in to continue to your workspace.': 'अपने खाते में जारी रखने के लिए साइन इन करें।',
    'Preferred language': 'पसंदीदा भाषा',
    'English': 'अंग्रेज़ी',
    'Hindi': 'हिन्दी',
    'Choose account type': 'खाते का प्रकार चुनें',
    'Patient': 'मरीज़',
    'Receptionist': 'रिसेप्शनिस्ट',
    'Doctor': 'डॉक्टर',
    'Email address': 'ईमेल पता',
    'Password': 'पासवर्ड',
    'Sign out': 'साइन आउट',
    'Notifications': 'सूचनाएँ',
    'unread': 'अपठित',
    '· Appointment request': '· अपॉइंटमेंट का अनुरोध',
    'New appointment': 'नया अपॉइंटमेंट',
    'Already signed in': 'पहले से साइन इन है',
    'Request another appointment': 'एक और अपॉइंटमेंट का अनुरोध करें',
    'No open times found in the next 14 days. Choose another time or update the doctor’s schedule.': 'अगले 14 दिनों में खाली समय नहीं मिला। दूसरा समय चुनें या डॉक्टर का शेड्यूल अपडेट करें।',
    'Please contact reception if this does not work for you.': 'यह समय ठीक न हो तो रिसेप्शन से संपर्क करें।',
    'Appointment not found.': 'अपॉइंटमेंट नहीं मिला।',
    'Choose a valid appointment time.': 'सही अपॉइंटमेंट समय चुनें।',
    'Choose a future appointment time.': 'आगे का अपॉइंटमेंट समय चुनें।',
    'Choose an appointment time.': 'अपॉइंटमेंट का समय चुनें।',
    'Choose a new appointment time.': 'नया अपॉइंटमेंट समय चुनें।',
    'You’re all caught up': 'अभी कोई नई सूचना नहीं है',
    'Appointment confirmations and updates from reception will appear here.': 'अपॉइंटमेंट की पुष्टि और रिसेप्शन के अपडेट यहाँ दिखेंगे।',
    'Mark read': 'पढ़ा हुआ चिह्नित करें',
    'Doctor workspace': 'डॉक्टर का कार्यक्षेत्र',
    'Patient workspace': 'मरीज़ का कार्यक्षेत्र',
    'Receptionist workspace': 'रिसेप्शन का कार्यक्षेत्र',
    'Good to see you,': 'नमस्कार,',
    'patient': 'मरीज़',
    'receptionist': 'रिसेप्शनिस्ट',
    'doctor': 'डॉक्टर',
    'confirmed': 'पक्का',
    'Waiting': 'प्रतीक्षा में',
    'Completed': 'पूरा हुआ',
    'Visit status': 'मुलाक़ात की स्थिति',
    'Mark completed': 'मुलाक़ात पूरी चिह्नित करें',
    'Your doctor will update this visit when it’s complete.': 'डॉक्टर मुलाक़ात पूरी होने पर स्थिति अपडेट करेंगे।',
    'Visit status updated; patient notified.': 'मुलाक़ात की स्थिति अपडेट हुई और मरीज़ को सूचना दी गई।',
    'Visit status saved.': 'मुलाक़ात की स्थिति सेव हो गई।',
    'Only a booked appointment can have a visit status.': 'सिर्फ़ बुक किए गए अपॉइंटमेंट की मुलाक़ात स्थिति बदली जा सकती है।',
    'The visit can only be marked completed.': 'मुलाक़ात को केवल पूरी चिह्नित किया जा सकता है।',
    'You can request a revisit after your doctor marks the visit completed.': 'डॉक्टर द्वारा मुलाक़ात पूरी चिह्नित करने के बाद ही दोबारा मिलने का अनुरोध करें।',
    'requested': 'अनुरोध भेजा गया',
    'rescheduled': 'समय बदला गया',
    'completed': 'पूरा हुआ',
    'Waiting for reception to book': 'रिसेप्शन द्वारा समय तय होने की प्रतीक्षा है',
    'Appointment': 'अपॉइंटमेंट',
    'Visit summary ready': 'मुलाक़ात का सारांश तैयार है',
    'Revisit · Visit summary ready': 'दोबारा मुलाक़ात · सारांश तैयार है',
    'Revisit': 'दोबारा मुलाक़ात',
    'Optional': 'वैकल्पिक',
    'Mark read': 'पढ़ा हुआ चिह्नित करें',
    'unread': 'अपठित',
    'your visit': 'आपकी मुलाक़ात',
    'today’s schedule': 'आज का शेड्यूल',
    'your clinic': 'आपका क्लिनिक',
    'Your care journey, all in one place.': 'आपकी देखभाल से जुड़ी जानकारी एक ही जगह।',
    'Review the doctor’s timetable, then confirm a patient at an open time.': 'डॉक्टर का समय देखें और खाली स्लॉट में मरीज़ का अपॉइंटमेंट पक्का करें।',
    'Your upcoming appointments and patient notes.': 'आपके आने वाले अपॉइंटमेंट और मरीज़ों की जानकारी।',
    'Total appointments': 'कुल अपॉइंटमेंट',
    'Needs scheduling': 'समय तय करना है',
    'Booked or updated': 'बुक या अपडेट हुए',
    'On your schedule': 'आपके शेड्यूल में',
    'Patient requests': 'मरीज़ के अनुरोध',
    'Patient summaries': 'मरीज़ के सारांश',
    'Confirmed visits': 'पक्की मुलाक़ातें',
    'My appointments': 'मेरे अपॉइंटमेंट',
    'Patient appointments': 'मरीज़ों के अपॉइंटमेंट',
    'Patient requests & bookings': 'मरीज़ के अनुरोध और बुकिंग',
    'total': 'कुल',
    'Your next step starts here': 'आपकी देखभाल की शुरुआत यहाँ से',
    'No appointments yet': 'अभी कोई अपॉइंटमेंट नहीं है',
    'Request an appointment and share a short note for your doctor.': 'अपॉइंटमेंट का अनुरोध करें और डॉक्टर के लिए छोटी जानकारी लिखें।',
    'New patient appointment requests will appear here.': 'मरीज़ों के नए अपॉइंटमेंट अनुरोध यहाँ दिखेंगे।',
    'Care feels better when it’s connected.': 'जुड़ी हुई देखभाल से बेहतर महसूस होता है।',
    'CarePath · Thoughtful care, better connected.': 'CarePath · बेहतर तालमेल, बेहतर देखभाल।',
    'YOUR CARE, MADE SIMPLE': 'आपकी देखभाल, अब आसान',
    'Ready to book your visit?': 'क्या आप अपॉइंटमेंट बुक करना चाहते हैं?',
    'Share a short note with your doctor. Reception will check the timetable and confirm a time with you.': 'डॉक्टर के लिए छोटी जानकारी लिखें। रिसेप्शन समय देखकर आपके अपॉइंटमेंट की पुष्टि करेगा।',
    'Request an appointment': 'अपॉइंटमेंट का अनुरोध करें',
    'YOUR NEXT VISIT': 'आपकी अगली मुलाक़ात',
    'General Medicine': 'सामान्य चिकित्सा',
    'Your doctor has your note and is ready for your visit.': 'डॉक्टर ने आपकी जानकारी देख ली है और मुलाक़ात के लिए तैयार हैं।',
    'REVISIT REQUEST': 'दोबारा मुलाक़ात का अनुरोध',
    'APPOINTMENT REQUEST': 'अपॉइंटमेंट का अनुरोध',
    'Reception is arranging your revisit': 'रिसेप्शन आपकी दोबारा मुलाक़ात का समय तय कर रहा है',
    'Reception is reviewing your request': 'रिसेप्शन आपके अनुरोध को देख रहा है',
    'We’ll let you know when a visit time is confirmed.': 'समय पक्का होने पर हम आपको बताएँगे।',
    'PREVIOUS VISIT': 'पिछली मुलाक़ात',
    'Visit time passed': 'मुलाक़ात का समय बीत गया',
    'Need to check in after your treatment? Request a revisit using the details from this visit.': 'इलाज के बाद फिर से डॉक्टर से मिलना है? पिछली मुलाक़ात की जानकारी से अनुरोध करें।',
    'Revisit requested': 'दोबारा मुलाक़ात का अनुरोध भेजा गया',
    'Revisit booked': 'दोबारा मुलाक़ात बुक हो गई',
    'Request a revisit': 'दोबारा मुलाक़ात का अनुरोध करें',
    'Request another appointment': 'एक और अपॉइंटमेंट का अनुरोध करें',
    'DOCTOR TIMETABLE': 'डॉक्टर का समय-सारणी',
    'Dr. Meera Iyer · General Medicine': 'डॉ. मीरा अय्यर · सामान्य चिकित्सा',
    'Clinic hours · 9:00 AM–5:00 PM · 30-minute appointments': 'क्लिनिक का समय · सुबह 9–शाम 5 · 30 मिनट के अपॉइंटमेंट',
    'Schedule date': 'शेड्यूल की तारीख',
    'booked': 'बुक',
    'open': 'खाली',
    'Available': 'उपलब्ध',
    'Time passed': 'समय बीत गया',
    'Good to see you,': 'नमस्कार,',
    'Appointment details': 'अपॉइंटमेंट की जानकारी',
    'Fields marked * are required': '* वाले सभी फ़ील्ड भरना ज़रूरी है',
    'Reschedule': 'समय बदलें',
    'Cancel': 'रद्द करें',
    'Reschedule appointment': 'अपॉइंटमेंट का समय बदलें',
    'Current time:': 'वर्तमान समय:',
    'Save new time': 'नया समय सेव करें',
    'Email me a reminder before a confirmed appointment (Optional)': 'पुष्टि किए गए अपॉइंटमेंट से पहले मुझे ईमेल रिमाइंडर भेजें (वैकल्पिक)',
    'Email me a reminder before a confirmed visit (Optional)': 'पुष्टि की गई मुलाक़ात से पहले मुझे ईमेल रिमाइंडर भेजें (वैकल्पिक)',
    'Appointment rescheduled. The clinic and doctor have been notified.': 'अपॉइंटमेंट का समय बदल गया है। क्लिनिक और डॉक्टर को सूचित कर दिया गया है।',
    'Appointment cancelled. The clinic and doctor have been notified.': 'अपॉइंटमेंट रद्द कर दिया गया है। क्लिनिक और डॉक्टर को सूचित कर दिया गया है।',
    'Email me a reminder before a confirmed appointment': 'पुष्टि किए गए अपॉइंटमेंट से पहले मुझे ईमेल रिमाइंडर भेजें',
    'Email me a reminder before a confirmed visit': 'पुष्टि की गई मुलाक़ात से पहले मुझे ईमेल रिमाइंडर भेजें',
    '(Optional)': '(वैकल्पिक)',
    'Clinic': 'क्लिनिक',
    'Select a clinic': 'क्लिनिक चुनें',
    'No verified clinics available': 'कोई सत्यापित क्लिनिक उपलब्ध नहीं है',
    'Doctor and specialty': 'डॉक्टर और विशेषज्ञता',
    'Select a doctor': 'डॉक्टर चुनें',
    'Choose a clinic first': 'पहले क्लिनिक चुनें',
    'Loading doctors…': 'डॉक्टर लोड हो रहे हैं…',
    'No doctors listed at this clinic': 'इस क्लिनिक में कोई डॉक्टर सूचीबद्ध नहीं है',
    'Could not load doctors': 'डॉक्टर लोड नहीं हो सके',
    'Choose a clinic and doctor first.': 'पहले क्लिनिक और डॉक्टर चुनें।',
    'Choose a doctor to see their available days and clinic hours.': 'डॉक्टर के उपलब्ध दिन और समय देखने के लिए डॉक्टर चुनें।',
    'Timetable unavailable; clinic hours are 9:00–17:00, Monday–Friday.': 'समय-सारणी उपलब्ध नहीं है; क्लिनिक सोमवार–शुक्रवार, 9:00–17:00 खुला है।',
    'Patient full name': 'मरीज़ का पूरा नाम',
    'Enter your full name': 'अपना पूरा नाम लिखें',
    'This name will appear on your appointment request. You can change it if you’re booking for someone else.': 'यह नाम आपके अपॉइंटमेंट अनुरोध पर दिखेगा। किसी और के लिए बुकिंग करने पर आप इसे बदल सकते हैं।',
    'Preferred date and time': 'पसंदीदा तारीख और समय',
    'Clinic hours are 9:00 AM–5:00 PM; the last appointment starts at 4:30 PM.': 'क्लिनिक का समय सुबह 9 से शाम 5 बजे तक है; आख़िरी अपॉइंटमेंट शाम 4:30 बजे शुरू होता है।',
    'Your message': 'आपकी जानकारी',
    'Describe what is bothering you and when it started…': 'बताएँ कि आपको क्या परेशानी है और यह कब शुरू हुई…',
    'Your original wording will stay visible to you and your doctor.': 'आपकी लिखी हुई मूल जानकारी आपको और डॉक्टर को दिखेगी।',
    'Create a draft summary': 'सारांश का मसौदा बनाएँ',
    'Optional. Only your message is sent when you choose to generate a draft.': 'वैकल्पिक। मसौदा बनाने पर सिर्फ़ आपकी जानकारी भेजी जाएगी।',
    'Create draft': 'मसौदा बनाएँ',
    'Optional: I agree to send my message to CarePath to create a draft summary.': 'वैकल्पिक: मैं मसौदा सारांश बनाने के लिए अपनी जानकारी CarePath को भेजने की सहमति देता/देती हूँ।',
    'Summary for your doctor': 'डॉक्टर के लिए सारांश',
    'Create a draft or write a short summary yourself…': 'मसौदा बनाएँ या खुद छोटा सारांश लिखें…',
    'Review and edit the summary before sharing it.': 'साझा करने से पहले सारांश जाँचें और संपादित करें।',
    'Send request to reception': 'रिसेप्शन को अनुरोध भेजें',
    'Use the button to prepare a draft, or send your original message without one.': 'मसौदा बनाने के लिए बटन का उपयोग करें, या बिना मसौदे के अपनी मूल जानकारी भेजें।',
    'Write a short summary if you want to share one…': 'यदि चाहें तो साझा करने के लिए छोटा सारांश लिखें…',
    'If you add a summary, approve it before sharing. Your original message can be sent on its own.': 'यदि आप सारांश जोड़ते हैं, तो साझा करने से पहले उसे मंज़ूरी दें। आप सिर्फ़ अपनी मूल जानकारी भी भेज सकते हैं।',
    'I reviewed this summary and approve sharing it with my doctor.': 'मैंने इस सारांश को जाँच लिया है और इसे डॉक्टर के साथ साझा करने की अनुमति देता/देती हूँ।',
    'A GOOD FIRST STEP': 'एक अच्छी शुरुआत',
    'Tell us how we can help.': 'बताएँ कि हम आपकी कैसे मदद कर सकते हैं।',
    'Share a preferred time and a short note. Reception will check the doctor’s timetable and confirm your appointment.': 'अपना पसंदीदा समय और छोटी जानकारी दें। रिसेप्शन डॉक्टर का शेड्यूल देखकर अपॉइंटमेंट पक्का करेगा।',
    '← My appointments': '← मेरे अपॉइंटमेंट',
    'Appointment request': 'अपॉइंटमेंट का अनुरोध',
    'WHAT HAPPENS NEXT': 'इसके बाद क्या होगा',
    'Your care team gets ready before you arrive.': 'आपके आने से पहले आपकी देखभाल टीम तैयारी करेगी।',
    'You send a request': 'आप अनुरोध भेजते हैं',
    'Include a preferred time and a short summary.': 'पसंदीदा समय और छोटा सारांश दें।',
    'Reception checks availability': 'रिसेप्शन उपलब्धता देखता है',
    'They match your request to the doctor’s schedule.': 'वे आपके अनुरोध को डॉक्टर के शेड्यूल से मिलाते हैं।',
    'You receive confirmation': 'आपको पुष्टि मिलेगी',
    'If the time changes, reception will let you know.': 'समय बदलने पर रिसेप्शन आपको बताएगा।',
    'Your preferred time is a request. Reception confirms the appointment after checking availability.': 'आपका पसंदीदा समय एक अनुरोध है। उपलब्धता देखकर रिसेप्शन अपॉइंटमेंट पक्का करेगा।',
    'Original note': 'मूल जानकारी',
    'Patient-reviewed summary': 'मरीज़ द्वारा जाँचा गया सारांश',
    'Visit notes': 'मुलाक़ात की जानकारी',
    'Care note': 'देखभाल की जानकारी',
    'Notify delay': 'देरी की सूचना दें',
    'Book time': 'समय बुक करें',
    'Change appointment time': 'अपॉइंटमेंट का समय बदलें',
    'Confirm revisit': 'दोबारा मुलाक़ात पक्की करें',
    'Confirm appointment': 'अपॉइंटमेंट पक्का करें',
    'Confirm booking': 'बुकिंग पक्की करें',
    'Confirm new time': 'नया समय पक्का करें',
    'Revisit request': 'दोबारा मुलाक़ात का अनुरोध',
    'Choose an open 30-minute slot from the doctor timetable (9:00 AM–5:00 PM).': 'डॉक्टर के शेड्यूल से 30 मिनट का खाली स्लॉट चुनें (सुबह 9–शाम 5 बजे)।',
    'Appointment time': 'अपॉइंटमेंट का समय',
    'Revisit appointment time': 'दोबारा मुलाक़ात का समय',
    'Closest open times': 'सबसे नज़दीकी खाली समय',
    'Matched to': 'इस समय के अनुसार',
    'No open times found in the next 14 days. Choose another time or update the doctor’s schedule.': 'अगले 14 दिनों में खाली समय नहीं मिला। दूसरा समय चुनें या डॉक्टर का शेड्यूल अपडेट करें।',
    'Notify patient of a delay': 'मरीज़ को देरी की सूचना दें',
    'Notify next 3': 'अगले 3 मरीज़ों को सूचित करें',
    'Notify the next 3 patients': 'अगले 3 मरीज़ों को सूचित करें',
    'Send delay updates': 'देरी के अपडेट भेजें',
    'Upcoming patients to notify:': 'सूचित किए जाने वाले आगामी मरीज़:',
    'If an earlier visit runs over, send an updated estimate. This won’t change booked appointment times.': 'अगर पिछली मुलाक़ात में अधिक समय लगे, तो नया अनुमान भेजें। इससे बुक किए गए समय नहीं बदलेंगे।',
    'Next slot by arrival order': 'आने के क्रम में अगला समय',
    'Earlier requests and walk-ins keep their place in line': 'पहले आए अनुरोध और वॉक-इन अपनी जगह बनाए रखते हैं',
    'The next open 30-minute slot is assigned in arrival order, including walk-ins.': 'वॉक-इन सहित, पहले आने वालों को अगला खाली 30-मिनट स्लॉट दिया जाता है।',
    'If an earlier visit runs over, send the patient an updated estimate. This won’t change their booked appointment time.': 'अगर पिछली मुलाक़ात में अधिक समय लगे, तो मरीज़ को नया अनुमान भेजें। इससे बुक किया गया समय नहीं बदलेगा।',
    'Estimated delay': 'देरी का अनुमान',
    'About 5 minutes': 'लगभग 5 मिनट',
    'About 10 minutes': 'लगभग 10 मिनट',
    'About 15 minutes': 'लगभग 15 मिनट',
    'About 20 minutes': 'लगभग 20 मिनट',
    'About 30 minutes': 'लगभग 30 मिनट',
    'About 45 minutes': 'लगभग 45 मिनट',
    'About 1 hour': 'लगभग 1 घंटा',
    'Message from reception': 'रिसेप्शन का संदेश',
    'Add a short note for the patient…': 'मरीज़ के लिए छोटा संदेश लिखें…',
    'Send delay update': 'देरी का अपडेट भेजें',
    'Request a revisit': 'दोबारा मुलाक़ात का अनुरोध करें',
    'Your doctor and previous visit details will carry over, so you only need to choose a preferred time.': 'डॉक्टर और पिछली मुलाक़ात की जानकारी अपने-आप जुड़ जाएगी। आपको सिर्फ़ पसंदीदा समय चुनना है।',
    'Previous visit': 'पिछली मुलाक़ात',
    'Anything new to tell the doctor?': 'डॉक्टर को कोई नई बात बतानी है?',
    'Add a short update since your last visit…': 'पिछली मुलाक़ात के बाद का छोटा अपडेट लिखें…',
    'Send revisit request': 'दोबारा मुलाक़ात का अनुरोध भेजें',
    'Appointment time passed': 'अपॉइंटमेंट का समय बीत गया',
    'Reception update: about': 'रिसेप्शन अपडेट: लगभग',
    'minutes behind': 'मिनट की देरी',
    'Private to patient and doctor': 'सिर्फ़ मरीज़ और डॉक्टर के लिए',
    'A simpler way to be seen': 'देखभाल का आसान तरीका',
    'Appointments': 'अपॉइंटमेंट',
    'Care': 'देखभाल',
    'Connection': 'जुड़ाव',
    'Opening CarePath…': 'CarePath खुल रहा है…',
    'Thoughtful care, better connected': 'बेहतर तालमेल, बेहतर देखभाल',
    'Request failed': 'अनुरोध पूरा नहीं हुआ',
    'Please sign in again.': 'कृपया फिर से साइन इन करें।',
    'Not signed in': 'साइन इन नहीं है',
    'Those sign-in details do not match this role.': 'साइन-इन की जानकारी इस खाते से मेल नहीं खाती।',
    'Choose a valid future preferred date and time.': 'आगे की सही तारीख और समय चुनें।',
    'Choose a clinic time between 9:00 AM and 4:30 PM in 30-minute increments.': 'सुबह 9 से शाम 4:30 बजे के बीच 30 मिनट के अंतर वाला समय चुनें।',
    'Choose an open 30-minute slot between 9:00 AM and 4:30 PM.': 'सुबह 9 से शाम 4:30 बजे के बीच 30 मिनट का खाली स्लॉट चुनें।',
    'That slot is already booked. Choose an open time from the doctor timetable.': 'यह स्लॉट पहले से बुक है। डॉक्टर के शेड्यूल से खाली समय चुनें।',
    'Write your message first.': 'पहले अपनी जानकारी लिखें।',
    'Please agree before sending your note to the summary service.': 'अपनी जानकारी सारांश सेवा को भेजने से पहले सहमति दें।',
    'Creating draft…': 'मसौदा बनाया जा रहा है…',
    'Create draft': 'मसौदा बनाएँ',
    'Draft ready. Review and approve it before sending.': 'मसौदा तैयार है। भेजने से पहले इसे जाँचें और मंज़ूरी दें।',
    'Appointment request sent to reception.': 'अपॉइंटमेंट का अनुरोध रिसेप्शन को भेज दिया गया।',
    'Appointment booked and patient notified.': 'अपॉइंटमेंट बुक हो गया और मरीज़ को सूचना दे दी गई।',
    'Revisit booked and patient notified.': 'दोबारा मुलाक़ात बुक हो गई और मरीज़ को सूचना दे दी गई।',
    'Appointment updated and patient notified.': 'अपॉइंटमेंट अपडेट हो गया और मरीज़ को सूचना दे दी गई।',
    'Revisit request sent to reception.': 'दोबारा मुलाक़ात का अनुरोध रिसेप्शन को भेज दिया गया।',
    'Delay update sent to the patient.': 'देरी का अपडेट मरीज़ को भेज दिया गया।',
    'Appointment is booked for': 'अपॉइंटमेंट इस समय बुक है:',
    'Your appointment time has changed. New time:': 'आपके अपॉइंटमेंट का समय बदल गया है। नया समय:',
    'Please contact reception if this does not work for you.': 'यह समय ठीक न हो तो रिसेप्शन से संपर्क करें।',
    'Your appointment is expected to start about': 'आपका अपॉइंटमेंट लगभग',
    'minutes later than planned. Your original booked time is unchanged.': 'मिनट देर से शुरू हो सकता है। आपका बुक किया हुआ समय वही है।',
    'Reception says:': 'रिसेप्शन का संदेश:',
    'requested an appointment.': 'ने अपॉइंटमेंट का अनुरोध किया।',
    'requested a revisit with': 'ने दोबारा मुलाक़ात का अनुरोध किया:',
    'requested a revisit after their previous appointment.': 'ने पिछली मुलाक़ात के बाद दोबारा मिलने का अनुरोध किया।'
  };
  const lang = localStorage.getItem('carepath_language') === 'hi' ? 'hi' : 'en';
  function translateText(value) {
    if (lang !== 'hi') return value;
    const trimmed = value.trim();
    if (!trimmed) return value;
    let result = dictionary[trimmed];
    if (!result) {
      let match = trimmed.match(/^Revisit · Visit summary ready$/);
      if (match) result = 'दोबारा मुलाक़ात · सारांश तैयार है';
      match = trimmed.match(/^· Scheduled for (.+)$/);
      if (!result && match) result = `· समय: ${match[1]}`;
      match = trimmed.match(/^Notifications(?:, (\d+) unread)?$/);
      if (!result && match) result = match[1] ? `सूचनाएँ, ${match[1]} अपठित` : 'सूचनाएँ';
      match = trimmed.match(/^Sign in as (patient|receptionist|doctor)$/i);
      if (match) result = `${{patient:'मरीज़', receptionist:'रिसेप्शनिस्ट', doctor:'डॉक्टर'}[match[1].toLowerCase()]} के रूप में साइन इन करें`;
      match = trimmed.match(/^Good to see you, (.+)$/);
      if (!result && match) result = `नमस्कार, ${match[1]}`;
      match = trimmed.match(/^Let’s take care of (.+)\.$/);
      if (!result && match) { const label = { 'your visit': 'आपकी मुलाक़ात', 'today’s schedule': 'आज का शेड्यूल', 'your clinic': 'आपका क्लिनिक' }[match[1]] || match[1]; result = `आइए, ${label} का ध्यान रखें।`; }
      match = trimmed.match(/^(.+) workspace$/);
      if (!result && match) result = `${({patient:'मरीज़', receptionist:'रिसेप्शन', doctor:'डॉक्टर'})[match[1]] || match[1]} का कार्यक्षेत्र`;
      match = trimmed.match(/^(.+) total$/);
      if (!result && match) result = `कुल ${match[1]}`;
      match = trimmed.match(/^(.+) marked your visit completed\.$/);
      if (!result && match) result = `${match[1]} ने आपकी मुलाक़ात पूरी चिह्नित की।`;
      match = trimmed.match(/^(.+) requested an appointment\.$/);
      if (!result && match) result = `${match[1]} ने अपॉइंटमेंट का अनुरोध किया।`;
      match = trimmed.match(/^(.+) requested a revisit with (.+)\.$/);
      if (!result && match) result = `${match[1]} ने ${match[2]} से दोबारा मुलाक़ात का अनुरोध किया।`;
      match = trimmed.match(/^(.+) requested a revisit after their previous appointment\.$/);
      if (!result && match) result = `${match[1]} ने पिछली मुलाक़ात के बाद दोबारा मिलने का अनुरोध किया।`;
      match = trimmed.match(/^Your appointment is booked for (.+)\.$/);
      if (!result && match) result = `आपका अपॉइंटमेंट ${match[1]} के लिए बुक है।`;
      match = trimmed.match(/^Your appointment time has changed\. New time: (.+)\. Please contact reception if this does not work for you\.$/);
      if (!result && match) result = `आपके अपॉइंटमेंट का समय बदल गया है। नया समय: ${match[1]}। यह समय ठीक न हो तो रिसेप्शन से संपर्क करें।`;
      match = trimmed.match(/^Your appointment is expected to start about (\d+) minutes later than planned\. Your original booked time is unchanged\.(.*)$/);
      if (!result && match) result = `आपका अपॉइंटमेंट तय समय से लगभग ${match[1]} मिनट देर से शुरू हो सकता है। आपका बुक किया हुआ समय वही है।${match[2]}`;
      match = trimmed.match(/^Reception update: about (\d+) minutes behind$/);
      if (!result && match) result = `रिसेप्शन अपडेट: लगभग ${match[1]} मिनट की देरी`;
      match = trimmed.match(/^About (\d+) minutes$/);
      if (!result && match) result = `लगभग ${match[1]} मिनट`;
    }
    if (!result) return value;
    const leading = value.match(/^\s*/)?.[0] || '';
    const trailing = value.match(/\s*$/)?.[0] || '';
    return leading + result + trailing;
  }
  function apply(root) {
    if (!root) return;
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
    document.title = lang === 'hi' ? 'CarePath · बेहतर तालमेल, बेहतर देखभाल' : 'CarePath · Thoughtful care, better connected';
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) node.nodeValue = translateText(node.nodeValue);
    root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el => {
      for (const attr of ['placeholder','aria-label','title']) if (el.hasAttribute(attr)) el.setAttribute(attr, translateText(el.getAttribute(attr)));
    });
  }
  function setLanguage(value) {
    localStorage.setItem('carepath_language', value === 'hi' ? 'hi' : 'en');
    location.reload();
  }
  document.documentElement.lang = lang;
  document.title = lang === 'hi' ? 'CarePath · बेहतर तालमेल, बेहतर देखभाल' : 'CarePath · Thoughtful care, better connected';
  apply(document.body);
  const observer = new MutationObserver(records => { for (const record of records) for (const node of record.addedNodes) if (node.nodeType === Node.ELEMENT_NODE) apply(node); });
  if (document.body) observer.observe(document.body, { childList: true, subtree: true });
  window.CarePathI18n = { lang, locale: lang === 'hi' ? 'hi-IN' : 'en-IN', translateText, apply, setLanguage };
})();
