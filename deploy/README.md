# Self-hosting on the Pi (ndavid.eu/kumiko)

Kumiko Designer is a static site (`index.html` plus its `css/` and `js/` files), so the Pi only needs a git checkout that your
web server (Express `express.static` or nginx `alias`) serves at `/kumiko/`. These files keep
that checkout in step with GitHub: every five minutes a systemd timer checks `main`, and if
there is a newer commit it fast-forwards. No build and no restart are needed.

## Install (once)

The checkout must be a plain clone of this repo at `~/kumiko-designer`, with no local edits
(the update is fast-forward only and stops rather than overwrite anything).

```bash
cd ~ && git clone https://github.com/ndavid42/kumiko-designer.git   # skip if it's already there
cd ~/kumiko-designer && git checkout main && git pull
sed "s/YOURUSER/$USER/g" deploy/kumiko-autodeploy.service | sudo tee /etc/systemd/system/kumiko-autodeploy.service >/dev/null
sudo cp deploy/kumiko-autodeploy.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now kumiko-autodeploy.timer
```

Check it now instead of waiting: `sudo systemctl start kumiko-autodeploy`.
See what it did: `journalctl -u kumiko-autodeploy -n 30`.
Turn it off: `sudo systemctl disable --now kumiko-autodeploy.timer`.

If the clone lives somewhere else, edit the two paths in the service file before copying it.

## Cloudflare cache

Cloudflare may keep serving the old files for a while after an update. Add a Cache
Rule for `ndavid.eu/kumiko*` with *Bypass cache*, or purge the cache after a release.
