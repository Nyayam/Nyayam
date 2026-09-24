# Classifier error analysis (held-out test set)


## keyword_rules

| text | gold | top-1 (p) | policy action |
|---|---|---|---|
| I want to take action against a store that sold me spoiled packaged food | consumer_refund | out_of_scope (1.00) | out_of_scope |
| my tablet has a charging port fault since purchase and the vendor is ignoring emails | consumer_refund | out_of_scope (1.00) | out_of_scope |
| Showroom sold scooter with a manufacturing defect and refuses to acknowledge it | consumer_refund | out_of_scope (1.00) | out_of_scope |
| Received a smartwatch that is clearly a duplicate and the site will not reverse the payment | consumer_refund | out_of_scope (1.00) | out_of_scope |
| electric kettle burnt on first use, retailer blames me | consumer_refund | out_of_scope (1.00) | out_of_scope |
| naya TV chal hi nahi raha aur dukaan wala bolta hai company se baat karo | consumer_refund | out_of_scope (1.00) | out_of_scope |
| resigned in may, F&F still not credited | salary_unpaid | out_of_scope (1.00) | out_of_scope |
| my manager says payroll issue but its been 60 days | salary_unpaid | out_of_scope (1.00) | out_of_scope |
| The agency that placed me as a nurse is not releasing my earnings | salary_unpaid | out_of_scope (1.00) | out_of_scope |
| Company closed its office and our dues were never cleared | salary_unpaid | out_of_scope (1.00) | out_of_scope |
| brick kiln owner kept our payment | salary_unpaid | tenant_deposit (1.00) | accept → tenant_deposit |
| job chhod di, hisaab abhi tak nahi kiya company ne | salary_unpaid | out_of_scope (1.00) | out_of_scope |
| Owner of the room I rented is claiming the fan was broken and keeping all my money | tenant_deposit | consumer_refund (0.50) | clarify |
| Security amount paid at start of the lease is not being refunded | tenant_deposit | salary_unpaid (1.00) | accept → salary_unpaid |
| ghar khali karne ke baad bhi advance nahi lauta | tenant_deposit | out_of_scope (1.00) | out_of_scope |
| kiraye wale ghar ka jama paisa nahi mil raha | tenant_deposit | out_of_scope (1.00) | out_of_scope |
| someone pretending to be from customer support drained my wallet | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| lost 12000 after scanning a qr code sent by a buyer | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| i got a call about my aadhaar being misused and paid a 'fine' to them | cyber_fraud | salary_unpaid (1.00) | accept → salary_unpaid |
| My account shows debits at 3 am which I didn't do | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| Paid a deposit for a rental flat seen online and the 'owner' vanished | cyber_fraud | tenant_deposit (0.60) | clarify |
| my debit card got cloned at an atm | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| a fake courier website took my card info | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| The work from home offer asked for 'security fee' and then deleted the chat | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| qr code scan karte hi paise kat gaye | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| fake call aaya bank se bolke, sab paise nikal liye | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| फोन पर बैंक वाला बनकर किसी ने मेरे खाते से पैसे निकाल लिए | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| क्यूआर कोड स्कैन करते ही पैसे कट गए | cyber_fraud | out_of_scope (1.00) | out_of_scope |
| cops told me to come back tomorrow and never registered anything | police_complaint | out_of_scope (1.00) | out_of_scope |
| somebody broke my car window and took my bag | police_complaint | out_of_scope (1.00) | out_of_scope |
| I was slapped and abused by a shopkeeper, want to report | police_complaint | out_of_scope (1.00) | out_of_scope |
| Someone keeps following my sister and threatening her | police_complaint | out_of_scope (1.00) | out_of_scope |
| got robbed at knifepoint near the metro | police_complaint | out_of_scope (1.00) | out_of_scope |
| mere sath mar peet hui hai | police_complaint | out_of_scope (1.00) | out_of_scope |
| koi gali mein roz pareshan karta hai aur dhamkata hai | police_complaint | out_of_scope (1.00) | out_of_scope |
| थानेदार रिपोर्ट नहीं लिख रहा | police_complaint | out_of_scope (1.00) | out_of_scope |
| my landlord wants to increase the rent by 20 percent | out_of_scope | tenant_deposit (1.00) | accept → tenant_deposit |
| Employer refuses to give experience letter | out_of_scope | salary_unpaid (1.00) | accept → salary_unpaid |
| how to register a rent agreement | out_of_scope | tenant_deposit (1.00) | accept → tenant_deposit |

## tfidf_wordchar_lr

| text | gold | top-1 (p) | policy action |
|---|---|---|---|
| Paid 30k for a camera that doesnt focus. seller now unreachable on the portal | consumer_refund | cyber_fraud (0.39) | clarify |
| naya TV chal hi nahi raha aur dukaan wala bolta hai company se baat karo | consumer_refund | salary_unpaid (0.42) | clarify |
| kiraye wale ghar ka jama paisa nahi mil raha | tenant_deposit | salary_unpaid (0.26) | clarify |
| lost 12000 after scanning a qr code sent by a buyer | cyber_fraud | out_of_scope (0.29) | clarify |
| My account shows debits at 3 am which I didn't do | cyber_fraud | out_of_scope (0.35) | clarify |
| Paid a deposit for a rental flat seen online and the 'owner' vanished | cyber_fraud | tenant_deposit (0.83) | accept → tenant_deposit |
| somebody is blackmailing me with private pictures online | cyber_fraud | police_complaint (0.36) | clarify |
| cops told me to come back tomorrow and never registered anything | police_complaint | cyber_fraud (0.29) | clarify |
| somebody broke my car window and took my bag | police_complaint | cyber_fraud (0.46) | clarify |
| what is the procedure to lodge an FIR | police_complaint | out_of_scope (0.60) | out_of_scope |
| थानेदार रिपोर्ट नहीं लिख रहा | police_complaint | tenant_deposit (0.28) | clarify |
| my landlord wants to increase the rent by 20 percent | out_of_scope | tenant_deposit (0.70) | accept → tenant_deposit |
| Employer refuses to give experience letter | out_of_scope | salary_unpaid (0.32) | clarify |
| Can a minor open a bank account | out_of_scope | cyber_fraud (0.63) | accept → cyber_fraud |
| PF ka paisa nahi nikal raha | out_of_scope | salary_unpaid (0.48) | clarify |
| जमीन की रजिस्ट्री का खर्च कितना है | out_of_scope | salary_unpaid (0.22) | clarify |

## emb_e5small_lr

| text | gold | top-1 (p) | policy action |
|---|---|---|---|
| saman kharab nikla, vapsi ka paisa nahi de rahe | consumer_refund | tenant_deposit (0.25) | clarify |
| brick kiln owner kept our payment | salary_unpaid | tenant_deposit (0.43) | accept → tenant_deposit |
| tankha nahi aayi is mahine bhi | salary_unpaid | out_of_scope (0.42) | out_of_scope |
| Paid a deposit for a rental flat seen online and the 'owner' vanished | cyber_fraud | tenant_deposit (0.63) | accept → tenant_deposit |
| thana incharge wont write down my report | police_complaint | out_of_scope (0.43) | out_of_scope |
| mere sath mar peet hui hai | police_complaint | out_of_scope (0.53) | out_of_scope |
| Employer refuses to give experience letter | out_of_scope | salary_unpaid (0.52) | accept → salary_unpaid |
| my neighbour's dog barks all night | out_of_scope | police_complaint (0.43) | clarify |
| PF ka paisa nahi nikal raha | out_of_scope | salary_unpaid (0.23) | clarify |