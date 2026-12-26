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

// 3. Patch legacy RN libraries directly in node_modules (avoids Gradle 8.13 afterEvaluate errors)
function findPackageDirs(nodeModulesDir) {
  if (!fs.existsSync(nodeModulesDir)) {
    return [];
  }
  const dirs = [];
  for (const entry of fs.readdirSync(nodeModulesDir, {withFileTypes: true})) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) {
      continue;
    }
    const full = path.join(nodeModulesDir, entry.name);
    if (entry.name.startsWith('@')) {
      for (const sub of fs.readdirSync(full, {withFileTypes: true})) {
        if (sub.isDirectory() || sub.isSymbolicLink()) {
          dirs.push(path.join(full, sub.name));
        }
      }
    } else {
      dirs.push(full);
    }
  }
  return dirs;
}

let patchedCount = 0;
for (const pkgDir of findPackageDirs(path.join(root, 'node_modules'))) {
  const pkgAndroidDir = path.join(pkgDir, 'android');
  const pkgGradle = path.join(pkgAndroidDir, 'build.gradle');
  if (!fs.existsSync(pkgGradle)) {
    continue;
  }
  let gradleTxt = fs.readFileSync(pkgGradle, 'utf8');
  let changed = false;

  // Replace deprecated Gradle `compile` configuration with `implementation`
  const nextGradle = gradleTxt.replace(/^(\s*)compile(\s+['"(])/gm, '$1implementation$2');
  if (nextGradle !== gradleTxt) {
    gradleTxt = nextGradle;
    changed = true;
  }

  // Add AGP 8 `namespace` from AndroidManifest.xml if missing
  const pkgManifest = path.join(pkgAndroidDir, 'src', 'main', 'AndroidManifest.xml');
  if (fs.existsSync(pkgManifest)) {
    const manifestTxt = fs.readFileSync(pkgManifest, 'utf8');
    const match = manifestTxt.match(/package="([^"]+)"/);
    if (match) {
      const pkgName = match[1];
      if (!/\bnamespace\s*(?:=\s*)?['"]/.test(gradleTxt) && /\bandroid\s*\{/.test(gradleTxt)) {
        gradleTxt = gradleTxt.replace(/\bandroid\s*\{/, `android {\n    namespace "${pkgName}"`);
        changed = true;
      }
      fs.writeFileSync(pkgManifest, manifestTxt.replace(/\s*package="[^"]+"/, ''), 'utf8');
      patchedCount++;
    }
  }

  if (changed) {
    fs.writeFileSync(pkgGradle, gradleTxt, 'utf8');
  }
}
console.log(`Patched AGP 8 compatibility for ${patchedCount} Android library manifest(s).`);

// 4. Update app_name in strings.xml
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

// 5. Set newArchEnabled=false for broad compatibility with community modules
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
