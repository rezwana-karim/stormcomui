# Conversation API: Manual Implementation Guide "https://developers.facebook.com/docs/marketing-api/conversions-api"

1. Manual Implementation Overview
Preview the steps involved in manually implementing the Conversions API
Step 1: Create your personalized instructions
Select the events and event details you want to send through the Conversions API and we'll create personalized, step-by-step instructions for completing the implementation process.
Step 2: Implement the Conversions API
To begin sending your selected events through the Conversions API, follow the steps in your personalized instructions, or send them to a developer who will complete the steps for you. You can monitor the progress of your implementation in Events Manager.
Step 3: Don't forget to monitor your event metrics
Once you've sent enough data through the Conversions API, you'll be able to monitor 3 metrics that indicate the health of your events. Monitoring each metric lets you see how it's performing and how you can help improve its results with best practices, which can lead to better ad performance and help lower your cost per result.
Event match quality
This metric shows how effective your customer information may be at matching event instances to a Facebook account.
Rate of deduplication
This metric shows the percentage of events from the pixel and the Conversions API that were deduplicated to achieve accurate counting.
Data freshness
This metric shows the delay between the time the event occurred and when we received it to evaluate how likely a person is to take your desired action after seeing your ad.
Conversions API event coverage
Sending the same events from both browser and server gives you more accurate data, so you can improve audience targeting and help lower your cost per result.
Visit the Help Center to learn more about each metric and its best practices. To see each metric, go to its tab in an event details page.


2. Generate an Access Token
An access token gives you access to the Conversions API. Each time you make an API call, you'll be required to use your access token.
Generate your access token and then copy it from below. For your security, Facebook won't save your access token. If you forget your access token, you can create a new one. Learn More
Set up direct integration
Direct integration is a more customizable option for setting up Conversions API and Meta Pixel. You’ll need developer support for this process.
Set up direct integration

Set up with Dataset Quality API
Recommended
Recommended
Include Dataset Quality API with your direct integration and get metrics like event match rate to help you monitor and optimize performance. Generating a Dataset Quality API token will also give permission to previously generated tokens.


EAAMpELg3k7gBQkJDIT9d7295xRq8HEpIFZBTm2ouesjwrey6mFTBZCXLOgf8I2QGx8aZAxdAeS5esfUh0WtmpXg0DR2ipPxaHJopOq1oIyBZBuppj8p5bBnd0S2l5cg1B4EHtgSuSEK1OQRd5bFFkZAq4ZB7TTqpaPCVfKMRuUZCKRygvk1LB5QhFKb17IRec1YsAZDZD



3. Send Events Through the API
Once you have an access token, choose which events you want to send from your server, build your payload and make requests. Your payload will include information about the events and parameters you want to send.
Make a POST Request
To send new events, make a POST request to this API's /events edge from this path: https://graph.facebook.com/{API_VERSION}/{PIXEL_ID}/events?access_token={TOKEN}.
When you post to this edge, Facebook creates new server events.
Learn More
Resources
List of Standard Events
Event Parameters
User Data Parameters
Custom Data Parameters
Build a Payload
See how your payload should be structured and check for any structural errors by using the Payload Helper to create a sample payload for your events.

https://developers.facebook.com/docs/marketing-api/conversions-api/payload-helper

{
    "data": [
        {
            "event_name": "Purchase",
            "event_time": 1770072932,
            "action_source": "website",
            "user_data": {
                "em": [
                    "7b17fb0bd173f625b58636fb796407c22b3d16fc78302d79f0fd30c2fc2fc068"
                ],
                "ph": [
                    null
                ]
            },
            "attribution_data": {
                "attribution_share": "0.3"
            },
            "custom_data": {
                "currency": "USD",
                "value": "142.52"
            },
            "original_event_data": {
                "event_name": "Purchase",
                "event_time": 1770072932
            }
        }
    ]
}


4. Include Selected Events and Parameters in Your Payload
Your colleague has defined the required events and parameters for a complete Conversions API set up.
Set Up Submit application Event
The submission of an application for a product, service or program you offer (example: credit card, educational program or job).
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Customize product Event
The customization of products through a configuration tool or other application your business owns.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Add payment info Event
The addition of customer payment information during a checkout process.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Complete registration Event
A submission of information by a customer in exchange for a service provided by your business (example: sign up for email subscription).
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Lead Event
A submission of information by a customer with the understanding that they may be contacted at a later date by your business.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Find location Event
When a person finds one of your locations via web or app, with an intention to visit (example: searching for a product and finding it at one of your local stores).
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Subscribe Event
The start of a paid subscription for a product or service you offer.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Initiate checkout Event
The start of a checkout process.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Add to wishlist Event
The addition of items to a wishlist (example: clicking an Add to Wishlist button on a website).
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Contact Event
A telephone/SMS, email, chat or other type of contact between a customer and your business.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Client User Agent - Do Not Hash
Set Up Add to cart Event
The addition of an item to a shopping cart or basket (example: clicking an Add to Cart button on a website).
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Start trial Event
The start of a free trial of a product or service you offer (example: trial subscription).
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Purchase Event
The completion of a purchase, usually signified by receiving order/purchase confirmation or a transaction receipt.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Search Event
A search performed on your website, app or other property (example: product searches, travel searches).
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up Schedule Event
The booking of an appointment to visit one of your locations.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Set Up View content Event
A visit to a content page you care about, such as a product page, landing page or article. Information about the page viewed can be passed to Facebook for use in dynamic ads.
Event Parameters
Event ID
Content Type
Opt Out
Content Category
Action Source
Data Processing Options
Num Items
Predicted LTV
Search String
Delivery Category
Order ID
Event Name
Event Source URL
Currency
Value
Content Name
Event Time
Content IDs
Status
Data Processing Options State
Contents
Data Processing Options Country
Customer Information Parameters
Email
Phone
Gender
Date of Birth
Last Name
First Name
City
State
Zip Code
Country
External ID
Client IP Address - Do Not Hash
Client User Agent - Do Not Hash
Click ID (fbc) Cookie - Do Not Hash
Browser ID (fbp) Cookie - Do Not Hash
Subscription ID - Do Not Hash
Event Transaction Time
The event_time parameter is the event transaction time. The specified time may be earlier than the time you send the event to Facebook. If the event_time is greater than 7 days in the past, we return an error for the entire request and process no events. Learn More
Deduplicating Pixel and Server Events
Facebook tries to deduplicate identical events sent through both the Meta Pixel and the Conversions API. We determine if events are identical based on their event ID and event name. Learn More
Batching Events
You can send up to 1,000 events in data. However, for optimal performance, we recommend sending events as soon as they occur. If any event you send within a batch is invalid, we reject the entire batch. Learn More
Test Your Events
Use a test ID to send test events directly from your server to verify that they're received correctly by Facebook.
Learn More
Debug Conversions API Issues: https://developers.facebook.com/docs/marketing-api/conversions-api/support#debug

https://eventsmanager.facebook.com/events_manager2/list/dataset/891637223731568/overview?business_id=483629060732012


5. Step 3: Don't forget to monitor your event metrics
Once you've sent enough data through the Conversions API, you'll be able to monitor 3 metrics that indicate the health of your events. Monitoring each metric lets you see how it's performing and how you can help improve its results with best practices, which can lead to better ad performance and help lower your cost per result.
Event match quality
This metric shows how effective your customer information may be at matching event instances to a Facebook account.
Rate of deduplication
This metric shows the percentage of events from the pixel and the Conversions API that were deduplicated to achieve accurate counting.
Data freshness
This metric shows the delay between the time the event occurred and when we received it to evaluate how likely a person is to take your desired action after seeing your ad.
Conversions API event coverage
Sending the same events from both browser and server gives you more accurate data, so you can improve audience targeting and help lower your cost per result.
Visit the Help Center to learn more about each metric and its best practices. To see each metric, go to its tab in an event details page.



# Meta Pixel

Install Meta Pixel on your website
The Meta Pixel is a piece of code that you add to your website by copying the base code below and pasting it into the header section of your website.
1
Copy base code
Copy the Meta Pixel base code below.
<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '891637223731568');
fbq('track', 'PageView');
</script>
<noscript><img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=891637223731568&ev=PageView&noscript=1"
/></noscript>
<!-- End Meta Pixel Code -->
2
Paste base code to website
Paste the Meta Pixel code between the <head> and </head> tags of your web page. You may already have other existing code between the head tags, so just place the pixel code underneath that, but above </head>. Install the base code on every page of your website.See more detailed instructions: https://developers.facebook.com/docs/meta-pixel/get-started/ 
​
See what your website code will look like with the Meta Pixel installed
![View Example Code](image.png)
3
Save website code changes
Before returning to this screen, refresh your website to save and confirm the changes you made to your website's code.