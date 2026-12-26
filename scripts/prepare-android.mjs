import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const appDir = path.join(androidDir, 'app');

if (!fs.existsSync(androidDir)) {
  throw new Error('android/ directory not found. Run React Native init first.');
}

// 1. Copy AndroidManifest.xml and file_provider_paths.xml from android-template/
const manifestSrc = path.join(root, 'android-template', 'AndroidManifest.xml');
const manifestDst = path.join(appDir, 'src', 'main', 'AndroidManifest.xml');
fs.copyFileSync(manifestSrc, manifestDst);

const xmlDir = path.join(appDir, 'src', 'main', 'res', 'xml');
fs.mkdirSync(xmlDir, {recursive: true});
fs.copyFileSync(
  path.join(root, 'android-template', 'file_provider_paths.xml'),
  path.join(xmlDir, 'file_provider_paths.xml'),
);

// 2. Link react-native-vector-icons fonts in android/app/build.gradle
const appGradlePath = path.join(appDir, 'build.gradle');
let appGradle = fs.readFileSync(appGradlePath, 'utf8');
const fontsLine = 'apply from: file("../../node_modules/react-native-vector-icons/fonts.gradle")';
if (!appGradle.includes('react-native-vector-icons/fonts.gradle')) {
  appGradle += `\n${fontsLine}\n`;
  fs.writeFileSync(appGradlePath, appGradle, 'utf8');
}

// 3. Patch root android/build.gradle to auto-assign AGP 8 namespaces for older RN modules
const rootGradlePath = path.join(androidDir, 'build.gradle');
let rootGradle = fs.readFileSync(rootGradlePath, 'utf8');
const namespacePatchMarker = '// AGP 8 namespace compatibility patch';
if (!rootGradle.includes(namespacePatchMarker)) {
  rootGradle += `
${namespacePatchMarker}
subprojects {
    afterEvaluate { project ->
        if (project.hasProperty('android')) {
            project.android {
                if (namespace == null) {
                    def manifestFile = file("\${project.projectDir}/src/main/AndroidManifest.xml")
                    if (manifestFile.exists()) {
                        def matcher = manifestFile.text =~ /package="([^"]+)"/
                        if (matcher) {
                            namespace matcher[0][1]
                        }
                    }
                    if (namespace == null) {
                        namespace project.group
                    }
                }
            }
        }
    }
}
`;
  fs.writeFileSync(rootGradlePath, rootGradle, 'utf8');
}

// 4. Patch legacy packages' manifests/build.gradle if they still declare package= or compile
for (const pkg of ['react-native-system-setting', 'react-native-orientation-locker']) {
  const pkgAndroidDir = path.join(root, 'node_modules', pkg, 'android');
  const pkgManifest = path.join(pkgAndroidDir, 'src', 'main', 'AndroidManifest.xml');
  const pkgGradle = path.join(pkgAndroidDir, 'build.gradle');
  if (fs.existsSync(pkgGradle)) {
    let gradleTxt = fs.readFileSync(pkgGradle, 'utf8');
    gradleTxt = gradleTxt.replace(/\bcompile(\s+['"(])/g, 'implementation$1');
    fs.writeFileSync(pkgGradle, gradleTxt, 'utf8');
  }
  if (fs.existsSync(pkgManifest) && fs.existsSync(pkgGradle)) {
    const manifestTxt = fs.readFileSync(pkgManifest, 'utf8');
    const match = manifestTxt.match(/package="([^"]+)"/);
    if (match) {
      const pkgName = match[1];
      let gradleTxt = fs.readFileSync(pkgGradle, 'utf8');
      if (!/namespace\s+['"]/.test(gradleTxt)) {
        gradleTxt = gradleTxt.replace(/android\s*\{/, `android {\n    namespace "${pkgName}"`);
        fs.writeFileSync(pkgGradle, gradleTxt, 'utf8');
      }
      fs.writeFileSync(pkgManifest, manifestTxt.replace(/\s*package="[^"]+"/, ''), 'utf8');
    }
  }
}

// 5. Update app_name in strings.xml
const stringsPath = path.join(appDir, 'src', 'main', 'res', 'values', 'strings.xml');
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  const appConfig = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
  stringsXml = stringsXml.replace(
    /<string name="app_name">[^<]*<\/string>/,
    `<string name="app_name">${appConfig.displayName || appConfig.name}</string>`,
  );
  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
}

// 6. Set newArchEnabled=false for broad compatibility with community modules
const gradlePropsPath = path.join(androidDir, 'gradle.properties');
if (fs.existsSync(gradlePropsPath)) {
  let props = fs.readFileSync(gradlePropsPath, 'utf8');
  if (/^newArchEnabled=.*$/m.test(props)) {
    props = props.replace(/^newArchEnabled=.*$/m, 'newArchEnabled=false');
  } else {
    props += '\nnewArchEnabled=false\n';
  }
  fs.writeFileSync(gradlePropsPath, props, 'utf8');
}

console.log('Android project prepared successfully.');
