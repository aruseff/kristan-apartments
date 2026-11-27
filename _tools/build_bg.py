"""Kept for convenience: builds all translated pages (bg and ru). See build_langs.py."""
import runpy, pathlib
runpy.run_path(str(pathlib.Path(__file__).with_name("build_langs.py")), run_name="__main__")
