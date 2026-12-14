"""Machine tending: three blanks from the feeder, machined, into the out tray."""
from corantic import lab

cobot, cnc = lab.device("cobot"), lab.device("cnc")
cobot.set_speed(mm_s=180)

for slot in ["A1", "A2", "A3"]:
    cobot.pick(slot=f"feeder.{slot}")
    cnc.open_door()
    cobot.load_machine()
    cnc.close_door()
    cnc.run_cycle()
    cnc.open_door()
    cobot.unload_machine()
    cobot.place(slot=f"outbin.{slot}")

print("Batch complete. 3 finished parts.")
