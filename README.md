# DormFix front-end

Plain HTML, CSS and JavaScript (ES modules).

## Run
ES modules do not work from `file://`. Use VS Code "Live Server" or:

    npx serve .

Open `login.html`.

## Mock mode
`js/config.js` has `USE_MOCK = true`. Test accounts (password `password1`):
`sophea.chan` (student), `chenda.lim` (manager), `vuthy.sok` (technician).
Set `USE_MOCK = false` to use the real API at `API_BASE_URL`.
