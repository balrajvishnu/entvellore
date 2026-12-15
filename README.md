# Raj Nursing Home — Website

A redesign of [entvellore.com](https://entvellore.com/) for Raj Nursing Home, Sainathapuram, Vellore: an ENT, Head & Neck and Psychiatry speciality hospital.

Static site, with no build step: plain HTML, CSS and JavaScript.

## Pages
- `index.html`: home (hero, doctors, departments, why us, services, location)
- `departments.html`: ENT, Head & Neck, Psychiatry, OPD & IPD, allied specialities
- `services.html`: all services and facilities
- `contact.html`: address, phones, hours, a message form that opens WhatsApp, and a map
- `appointment.html`: 4-step booking wizard that sends the request to the hospital's WhatsApp

## Run locally
Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

## Deploy
Works on any static host. On GitHub, use Settings → Pages → Deploy from branch `main` / root.
