import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const appDir = path.join(androidDir, 'app');

if (!fs.existsSync(androidDir)) {
  throw new Error('android/ directory not found. Run React Native init first.');
}

// 1. Copy AndroidManifest.xml from android-template/
fs.copyFileSync(
  path.join(root, 'android-template', 'AndroidManifest.xml'),
  path.join(appDir, 'src', 'main', 'AndroidManifest.xml'),
);

// 2. Copy built-in SystemControls Kotlin native module and register in MainApplication.kt
const pkgRel = path.join('java', 'com', 'webviewmediashell');
const javaDir = path.join(appDir, 'src', 'main', pkgRel);
fs.mkdirSync(javaDir, {recursive: true});

for (const ktFile of ['SystemControlsModule.kt', 'SystemControlsPackage.kt']) {
  fs.copyFileSync(
    path.join(root, 'android-template', ktFile),
    path.join(javaDir, ktFile),
  );
}

const mainAppPath = path.join(javaDir, 'MainApplication.kt');
if (fs.existsSync(mainAppPath)) {
  let mainApp = fs.readFileSync(mainAppPath, 'utf8');
  if (!mainApp.includes('SystemControlsPackage()')) {
    const updated = mainApp.replace(
      /(PackageList\(this\)\.packages\.apply\s*\{)/,
      '$1\n              add(SystemControlsPackage())',
    );
    if (updated === mainApp) {
      throw new Error('Could not register SystemControlsPackage() in MainApplication.kt');
    }
    fs.writeFileSync(mainAppPath, updated, 'utf8');
  }
} else {
  console.warn(`MainApplication.kt not found at ${mainAppPath}; skipping package registration.`);
}

// 3. Patch any legacy RN libraries in node_modules for AGP 8 compatibility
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

  const nextGradle = gradleTxt.replace(/^(\s*)compile(\s+['"(])/gm, '$1implementation$2');
  if (nextGradle !== gradleTxt) {
    gradleTxt = nextGradle;
    changed = true;
  }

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

// 5. Set newArchEnabled=false for reliable compilation across community modules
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
