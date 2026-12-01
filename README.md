# Readme.md

In this project the main objectives are to develop and implement an open-source web application that will use node and express. I will use SQLite for local storage for simplicity and keep the UI quite simple. 

I will have 2 separate implementations; I will create 2 branches off the main branch. The first branch will demonstrate SQL injection, XSS vulnerabilities (e.g., Reflected, Stored and DOM based), it will be named ‘insecure.I will then have a secure implementation of the Pastebin on a branch named ‘secure’ that patches all these vulnerabilities 

I will apply mitigations/solutions within the secure branch to clearly demonstrate understanding of these vulnerabilities, also providing detailed explanations within the branches README.md and within this report. The project is required to contain Cross site requested forgery token, proper session management, Use of security headers, and robust logging and monitoring incorporated in the application. 

As mentioned briefly, the aim of this project is not to demonstrate building web applications or UI/UX designing but testing my understanding of secure programming concepts. I will have a public Github repository with both variations of the code. The readme will have detailed setup steps, and I plan to use git issues & git project to demonstrate project planning and implementation.  

## Project Requirments 

Definition: Paste-locker is a Pastebin, it stores unformatted plaintext. Does not store images or files or other documents. It will be retrieved with a short unique URL. The default visibility of a paste will be set to unlisted so a link will need to be shared by the owner to access it, so publishing is a choice not the default. The expiry of a paste will be set upon its generation. 
 
Within scope: 

    - The end user will be able to register an account on paste-locker 

    - The end user will be able to login to their account on paste-locker 

    - The end user can make a paste 

    - The end user can view their own or other public pastes. 

    - The end user can delete their own paste 

    - The end user can search for pastes 

    - The end user can not view other unpermitted pastes 

    - The end user can set an expiry on the paste upon creation 

**Out of scope**: 

    - It will not format or render anything, it is going to be a simple plain text field for a paste, it will not render HTML or markdown. 

    - There will be no document uploads (Images or files) 

    - Reset tokens will be displayed in the console not via email for simplicity 

    - It is not a notes app is persistent and private 

## Functional Requirements: 

    - The web application will offer the ability to create an account. 

    - The web application wiill offer the ability to login to a registered account 

    - The web application wiill offer the ability to log out of an account 

    - The web application will allow the user to create a paste. 

    - The web application will allow an authorised user to view a paste via a URL. 

    - The web application will offer the user the ability to edit paste. 

    - The web application will allow the owner to delete their own paste. 

    - The web application will offer administrators the ability to delete pastes 

    - The web application will allow users to browse public pastes that are unexpired, 

## Non-Functional Requirements: 

    - Performance: For pastes under 150kb. Most (95%) of pastes creations and read operaitons should be completed within 1 second, not taking network time into account. 

    - Availability: For the duration of this project the web-app should have at least 98% percent availability monthly. 

    - Maximum paste sizes: The app should only accept pastes upto 1mb nothing larger and give clear display messages upon rejection. 

    - Traffic capacity: The web application should be able to support 70 concurrent users and store up to 50,000 pastes.  

    - Expiry: The expiration date is set upon paste creation and will no longer be accesible and removed from storage when the expiry is met. 

    - SEO: to be confirmed 

    - Logging/monitoring: The system will have implemented high-quality logging and monitoring for the safety of the end user, and so i can continue to apply mitagations and solutions during the maintenance phase of this projects lifecycle. 