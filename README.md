<h1 align="center">Keepux · کیپوکس</h1>

<p align="center">Keep purchase records, repair costs, warranties and subscriptions together.<br />See which renewals are coming up and what each item has cost over time.</p>

<p align="center"><a href="keepux/README.md">Installation guide</a> &nbsp; · &nbsp; <a href="keepux/config.example.php">Configuration</a> &nbsp; · &nbsp; <a href="keepux/schema">Database schemas</a> &nbsp; · &nbsp; <a href="https://jx3.ir/">Jarvixxx</a></p>

<p align="center"><a href="docs/images/insights.png"><img src="docs/images/insights.png" width="100%" alt="Keepux costs by device, warranty chart and subscription spending" /></a></p>

<p align="center"><sub>The Insights view of a local SQLite instance with four sample devices and three subscriptions.</sub></p>

## A first week with Keepux

- **After a purchase**, add the device, receipt and warranty dates to one record.
- **After a repair**, record the cost and parts. Insights combines repair spending with the purchase price.
- **Before a renewal**, check the next billing date, cycle and payment history.

| Overview with upcoming renewals | نمای فارسی دارایی‌ها و تمدیدها |
| :---: | :---: |
| ![Overview with upcoming renewals](docs/images/overview-en.png) | ![نمای فارسی دارایی‌ها و تمدیدها](docs/images/overview-fa.png) |

<p dir="rtl" align="right">در کیپوکس می‌توانی فاکتور، تاریخ گارانتی و هزینهٔ تعمیر هر وسیله را یک‌جا ثبت کنی و موعد تمدید اشتراک‌ها را در نمای کلی ببینی.</p>

## Run locally

The application lives in [keepux/](keepux/). Use PHP 8 with PDO SQLite, mbstring and fileinfo for local development.

```sh
git clone https://github.com/Daronely/keepux.git
cd keepux/keepux
cp config.example.php config.php
```

In the new file, set `db_driver` to `sqlite`, `domain` to an empty string and `app_url` to `http://127.0.0.1:3032`. Choose a random cron secret and keep the SQLite file and uploaded documents outside the served directory.

```sh
php -S 127.0.0.1:3032
```

Visit [the dashboard](http://127.0.0.1:3032/) and create a local account. Keep the configuration file private. For a hosted MySQL installation, follow the [cPanel guide](keepux/README.md#install-on-cpanel).
