import os
import re
import json
import tomllib
from pathlib import Path
from typing import List, Dict, Any, Optional

class DiscoveredDependency:
    def __init__(
        self,
        name: str,
        version: str,
        version_raw: str,
        ecosystem: str,
        is_direct: bool = True,
        manifest_file: str = "",
        license: Optional[str] = None,
        supplier: Optional[str] = None
    ):
        self.name = name.strip()
        self.version = version.strip() if version else "UNKNOWN"
        self.version_raw = version_raw.strip() if version_raw else ""
        self.ecosystem = ecosystem  # 'PyPI' or 'npm'
        self.is_direct = is_direct
        self.manifest_file = manifest_file
        self.license = license
        self.supplier = supplier
        self.purl = self.generate_purl()

    def generate_purl(self) -> str:
        """Generate official Package URL (PURL) according to spec."""
        eco = "pypi" if self.ecosystem.lower() == "pypi" else "npm"
        v_str = f"@{self.version}" if self.version and self.version != "UNKNOWN" else ""
        return f"pkg:{eco}/{self.name}{v_str}"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "version": self.version,
            "version_raw": self.version_raw,
            "ecosystem": self.ecosystem,
            "is_direct": self.is_direct,
            "purl": self.purl,
            "license": self.license,
            "supplier": self.supplier,
            "manifest_file": self.manifest_file
        }


class ProjectParser:
    """
    Analyzes project directories and files to extract direct and transitive dependencies
    from Python and JavaScript manifest and lockfiles.
    """

    # Regex to clean version specifiers like ==1.2.3, >=1.2.3, ~1.2.3, ^1.2.3
    VERSION_EXTRACTOR = re.compile(r"^([a-zA-Z0-9_\-\.]+)\s*([=><~^!]{1,2})?\s*([0-9a-zA-Z_\-\.\*]+)?")

    @classmethod
    def parse_path(cls, path_to_scan: str) -> List[DiscoveredDependency]:
        target = Path(path_to_scan).resolve()
        dependencies: List[DiscoveredDependency] = []

        if target.is_file():
            deps = cls._parse_single_file(target, target.parent)
            dependencies.extend(deps)
        elif target.is_dir():
            # Walk through directory finding manifest files
            for root, dirs, files in os.walk(target):
                # Prune node_modules, .git, venv, __pycache__ to avoid infinite walks
                dirs[:] = [d for d in dirs if d not in {".git", "node_modules", "venv", ".venv", "__pycache__", ".tox", "dist", "build"}]

                for file in files:
                    file_lower = file.lower()
                    full_path = Path(root) / file
                    if file_lower in {"requirements.txt", "pyproject.toml", "pipfile.lock", "poetry.lock", "package.json", "package-lock.json"}:
                        deps = cls._parse_single_file(full_path, target)
                        dependencies.extend(deps)

        # Deduplicate while preserving lockfile accuracy (prefer exact versions over range versions)
        return cls._deduplicate_dependencies(dependencies)

    @classmethod
    def _parse_single_file(cls, file_path: Path, base_dir: Path) -> List[DiscoveredDependency]:
        filename = file_path.name.lower()
        rel_path = str(file_path.relative_to(base_dir)) if base_dir in file_path.parents else file_path.name

        try:
            if filename == "requirements.txt" or filename.endswith(".txt"):
                return cls._parse_requirements_txt(file_path, rel_path)
            elif filename == "pyproject.toml":
                return cls._parse_pyproject_toml(file_path, rel_path)
            elif filename == "pipfile.lock":
                return cls._parse_pipfile_lock(file_path, rel_path)
            elif filename == "poetry.lock":
                return cls._parse_poetry_lock(file_path, rel_path)
            elif filename == "package-lock.json":
                return cls._parse_package_lock_json(file_path, rel_path)
            elif filename == "package.json":
                return cls._parse_package_json(file_path, rel_path)
        except Exception as e:
            # Safely capture parser failures without crashing entire scan
            print(f"Warning: Failed to parse {file_path}: {e}")
            return []

        return []

    @classmethod
    def _parse_requirements_txt(cls, file_path: Path, rel_path: str) -> List[DiscoveredDependency]:
        deps: List[DiscoveredDependency] = []
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            for line in f:
                line = line.strip()
                # Skip comments and flags
                if not line or line.startswith("#") or line.startswith("-") or line.startswith("--"):
                    continue

                # Strip inline comments
                if " #" in line:
                    line = line.split(" #")[0].strip()

                # Strip environment markers (e.g., ; python_version >= '3.8')
                if ";" in line:
                    line = line.split(";")[0].strip()

                # Parse package name and version
                # Common patterns: package==1.2.3, package>=1.2.3, package~=1.2.3
                if "==" in line:
                    parts = line.split("==")
                    name = parts[0].strip()
                    version = parts[1].strip()
                    deps.append(DiscoveredDependency(name, version, line, "PyPI", is_direct=True, manifest_file=rel_path))
                elif ">=" in line:
                    parts = line.split(">=")
                    name = parts[0].strip()
                    version = parts[1].strip().split(",")[0].strip()
                    deps.append(DiscoveredDependency(name, version, line, "PyPI", is_direct=True, manifest_file=rel_path))
                elif "~=" in line:
                    parts = line.split("~=")
                    name = parts[0].strip()
                    version = parts[1].strip().split(",")[0].strip()
                    deps.append(DiscoveredDependency(name, version, line, "PyPI", is_direct=True, manifest_file=rel_path))
                else:
                    # Unpinned or wildcard version
                    match = cls.VERSION_EXTRACTOR.match(line)
                    if match:
                        name = match.group(1).strip()
                        version = match.group(3).strip() if match.group(3) else "UNKNOWN"
                        deps.append(DiscoveredDependency(name, version, line, "PyPI", is_direct=True, manifest_file=rel_path))

        return deps

    @classmethod
    def _parse_pyproject_toml(cls, file_path: Path, rel_path: str) -> List[DiscoveredDependency]:
        deps: List[DiscoveredDependency] = []
        with open(file_path, "rb") as f:
            data = tomllib.load(f)

        # 1. Check PEP 621 [project.dependencies]
        project_deps = data.get("project", {}).get("dependencies", [])
        if isinstance(project_deps, list):
            for entry in project_deps:
                cleaned = re.split(r"[><=~!;,]", entry)[0].strip()
                v_match = re.search(r"==\s*([0-9a-zA-Z_\-\.]+)", entry)
                version = v_match.group(1) if v_match else "UNKNOWN"
                if cleaned:
                    deps.append(DiscoveredDependency(cleaned, version, entry, "PyPI", is_direct=True, manifest_file=rel_path))

        # 2. Check Poetry [tool.poetry.dependencies]
        poetry_deps = data.get("tool", {}).get("poetry", {}).get("dependencies", {})
        if isinstance(poetry_deps, dict):
            for name, spec in poetry_deps.items():
                if name.lower() == "python":
                    continue
                version = "UNKNOWN"
                if isinstance(spec, str):
                    # Poetry versions like ^1.2.3, ~1.2, 1.2.3
                    version = spec.lstrip("^~=>=<").strip()
                elif isinstance(spec, dict) and "version" in spec:
                    version = str(spec["version"]).lstrip("^~=>=<").strip()
                deps.append(DiscoveredDependency(name, version, str(spec), "PyPI", is_direct=True, manifest_file=rel_path))

        return deps

    @classmethod
    def _parse_pipfile_lock(cls, file_path: Path, rel_path: str) -> List[DiscoveredDependency]:
        deps: List[DiscoveredDependency] = []
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        for section in ["default", "develop"]:
            packages = data.get(section, {})
            for name, details in packages.items():
                version_raw = details.get("version", "")
                version = version_raw.replace("==", "").strip() if version_raw else "UNKNOWN"
                deps.append(DiscoveredDependency(
                    name=name,
                    version=version,
                    version_raw=version_raw,
                    ecosystem="PyPI",
                    is_direct=(section == "default"),
                    manifest_file=rel_path
                ))
        return deps

    @classmethod
    def _parse_poetry_lock(cls, file_path: Path, rel_path: str) -> List[DiscoveredDependency]:
        deps: List[DiscoveredDependency] = []
        with open(file_path, "rb") as f:
            data = tomllib.load(f)

        packages = data.get("package", [])
        for pkg in packages:
            name = pkg.get("name")
            version = pkg.get("version", "UNKNOWN")
            category = pkg.get("category", "main")
            if name:
                deps.append(DiscoveredDependency(
                    name=name,
                    version=version,
                    version_raw=f"=={version}",
                    ecosystem="PyPI",
                    is_direct=(category == "main"),
                    manifest_file=rel_path
                ))
        return deps

    @classmethod
    def _parse_package_json(cls, file_path: Path, rel_path: str) -> List[DiscoveredDependency]:
        deps: List[DiscoveredDependency] = []
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        for dep_type in ["dependencies", "devDependencies"]:
            group = data.get(dep_type, {})
            is_direct = (dep_type == "dependencies")
            if isinstance(group, dict):
                for name, ver_spec in group.items():
                    clean_ver = str(ver_spec).lstrip("^~>=<=").strip()
                    deps.append(DiscoveredDependency(
                        name=name,
                        version=clean_ver,
                        version_raw=str(ver_spec),
                        ecosystem="npm",
                        is_direct=is_direct,
                        manifest_file=rel_path
                    ))
        return deps

    @classmethod
    def _parse_package_lock_json(cls, file_path: Path, rel_path: str) -> List[DiscoveredDependency]:
        deps: List[DiscoveredDependency] = []
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        # Check lockfileVersion 2 or 3 (modern "packages" key)
        if "packages" in data and isinstance(data["packages"], dict):
            root_direct_names = set()
            root_pkg = data["packages"].get("", {})
            for d in root_pkg.get("dependencies", {}).keys():
                root_direct_names.add(d)
            for d in root_pkg.get("devDependencies", {}).keys():
                root_direct_names.add(d)

            for key, pkg_info in data["packages"].items():
                if not key:
                    continue  # Root project package
                
                # Extract clean name: node_modules/@scope/pkg or node_modules/pkg
                pkg_name = key.replace("node_modules/", "").split("node_modules/")[-1]
                version = pkg_info.get("version", "UNKNOWN")
                license_str = pkg_info.get("license")
                is_direct = (pkg_name in root_direct_names)

                deps.append(DiscoveredDependency(
                    name=pkg_name,
                    version=version,
                    version_raw=version,
                    ecosystem="npm",
                    is_direct=is_direct,
                    manifest_file=rel_path,
                    license=license_str
                ))

        # Check lockfileVersion 1 ("dependencies" key)
        elif "dependencies" in data and isinstance(data["dependencies"], dict):
            for name, pkg_info in data["dependencies"].items():
                version = pkg_info.get("version", "UNKNOWN")
                # Direct if in root
                deps.append(DiscoveredDependency(
                    name=name,
                    version=version,
                    version_raw=version,
                    ecosystem="npm",
                    is_direct=True,
                    manifest_file=rel_path
                ))
                # Transitive dependencies nested
                if "dependencies" in pkg_info:
                    for sub_name, sub_info in pkg_info["dependencies"].items():
                        sub_ver = sub_info.get("version", "UNKNOWN")
                        deps.append(DiscoveredDependency(
                            name=sub_name,
                            version=sub_ver,
                            version_raw=sub_ver,
                            ecosystem="npm",
                            is_direct=False,
                            manifest_file=rel_path
                        ))

        return deps

    @classmethod
    def _deduplicate_dependencies(cls, dependencies: List[DiscoveredDependency]) -> List[DiscoveredDependency]:
        """
        Deduplicates dependencies across multiple manifests while prioritizing
        exact pinned versions and direct dependencies.
        """
        dep_map: Dict[str, DiscoveredDependency] = {}
        for dep in dependencies:
            key = f"{dep.ecosystem.lower()}::{dep.name.lower()}"
            if key not in dep_map:
                dep_map[key] = dep
            else:
                existing = dep_map[key]
                # If existing version is UNKNOWN and new one is concrete, replace
                if existing.version == "UNKNOWN" and dep.version != "UNKNOWN":
                    dep_map[key] = dep
                # If existing is transitive but current is direct, retain direct status
                elif dep.is_direct and not existing.is_direct:
                    existing.is_direct = True

        return list(dep_map.values())
