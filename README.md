A browser microphone widget that estimates sound level locally.

Live tool and hosted embed: https://livedecibelmeter.com/

## Use it

Put `widget.js` on your site and add this to the HTML.

```html
<script type="module" src="./widget.js"></script>
<decibel-meter-widget></decibel-meter-widget>
```

The module registers the element. It has no dependencies or required setup.
Use HTTPS or localhost and grant microphone access. The reading is an uncalibrated estimate for informal comparisons. Browser and device processing affect the reading. Audio stays in the browser. Click Stop to release the microphone.

[Live demo](https://indragni.github.io/decibel-meter-widget/) · [Hosted embed setup](https://livedecibelmeter.com/embed-on-your-site/)

Licensed under MIT.
