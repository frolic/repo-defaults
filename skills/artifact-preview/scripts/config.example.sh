# Settings for one site. Copy to $PREVIEW_DIR/config.sh (default ~/artifact-preview/config.sh).

# The site's folder. BUILD runs here.
SITE=/home/user/my-repo/apps/site

# Builds the site. A plain Vite site builds with a relative base. A site that needs an absolute
# base, such as Vocs or another RSC site, builds with the placeholder instead, and relocate.mjs
# fixes the paths: BUILD='DOCS_BASE_PATH=/__artifact_base__ pnpm build'.
BUILD='pnpm vite build --base ./'

# The build output, relative to SITE.
OUT=dist

# Files and folders that loop.sh watches for a source change.
WATCH="$SITE/src $SITE/index.html $SITE/vite.config.ts"

# A path under WATCH that a change must not trigger a build for, such as generated files.
IGNORE='*/node_modules/*'

# Output files to leave out of the artifact. An artifact holds at most 512 files.
DROP=''

# A regex whose first group is a build id that changes on every build, such as
# '"_buildId":"([^"]+)"' for Waku. Leave it empty if the build has none.
BUILD_ID_PATTERN=''
